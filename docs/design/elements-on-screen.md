# Elements on screen: zoom, named persons, camps, and what is missing

**Status: open.** Tracked by the discussion issue [#413](https://github.com/ChrisKre/hannibal-studio/issues/413). Workshop 3 of the owner's five workshops (December 2026). Nothing here is decided and no feature code was written. The recommendations are the agent's; the [questions](#questions-for-the-owner) are the owner's.

## The problem

The owner, 25 December: counters must grow and shrink with the camera; Hannibal and other main persons must appear on the map; elements are missing; the camp sign is not liked.

1. **A zoom does not feel like coming closer**, because the counters stand still in size while the land grows under them.
2. **The film has no person in it.** Every body is a counter without a name, although 19 of 30 episodes have Hannibal among the people of their events.
3. **The catalogue covers the Rhône**, not the series: no town, no battle line, no weather, four sides.

How the ground, mountains, trees and roads look belongs to Workshop 4 ([#407](https://github.com/ChrisKre/hannibal-studio/issues/407)). Standing rule for everything below: one empire has one colour across all elements.

## New direction from the owner: small formations

On the evening of 25 December, after this page was written, the owner said on the new map looks ([#407](https://github.com/ChrisKre/hannibal-studio/issues/407)) that he prefers small formations of figures, embedded in the terrain, to wood counters, and asked to explore that further. It is an exploration and not a decision; the findings are in [#442](https://github.com/ChrisKre/hannibal-studio/issues/442). What it does to this page:

- **Zoom (question 1)** may be answered by the element itself: figures close up, a block under a pennant in the middle, the pennant alone on wide maps. The question rests until he has judged the formations. The measurement stays valid for either: today nothing on the map grows for most of the zoom.
- **Persons (question 2)**: the standard should share its shape with the formations' pennant.
- **Camps (question 4)** and boats need the same light and shadow as the formations.
- **Not touched**: the bugs, who gets a standard, colours of further peoples, towns, routes, weather.

## 1. Counters and zoom

### What happens today

Two things are meant by "scale with the camera":

- **Moving the camera sideways already works.** Every mark stands on stage metres and moves with the ground.
- **Zoom mostly does not.** `counterSize` (`src/web/signs.ts:585`) grows a counter only between 12 and 6.5 metres a unit, which is a picture 15.4 to 8.3 km wide, from 19 to 26 units. Wider or closer, the size is fixed. Camps follow the same clamp (`src/web/frame.ts:492`), boats and animals another one (`frame.ts:489`), so they do not even grow together.

Measured over the five scenes that exist, one sample every 0.25 s of what the film shows, by the scene files alone:

| Measure | Result |
|---|---|
| Zoom that happens while the counters are frozen in size (counted in doublings) | **78 %** |
| Time spent inside the window where they do grow | 16 % |
| Width of the picture | 2.6 to 2,400 km, half the time under 26 km |

### Options

![The same place at 80, 14 and 5 km with four size rules](elements-on-screen/counter-size.jpg)

Rows from top: today, gentle, strong, world size. The groups are placed for the test, not facts.

| Rule | How it feels | Size at 80 / 14 / 5 km (units, face) | Samples with overlapping counters, of 1,950 | Cost |
|---|---|---|---|---|
| **Today**: size on screen, small window | The land zooms, the troops do not | 19 / 20 / 26 | 144 | none |
| **Gentle**: 8 times closer is 2 times bigger | Noticed only side by side | 15 / 27 / 38 | 144 | spacing in close shots |
| **Strong**: 4 times closer is 2 times bigger | The troops come towards you | 15 / 32 / 54 | 146 | the same, a little more |
| **World**: always 600 m of ground | True to the zoom, useless at both ends | 10 / 55 / 154 | 342 | unreadable far out, covers the ground close |

Bodies in a contact fight are left out of the overlap count, because they are meant to touch. 133 of today's 144 overlaps are in the old Alps half minute.

**Recommendation: strong**, as one rule for counters, camps, boats, animals and standards: `19 × (31.25 / metres a unit)^½`, never under 15 (column 13) and never over 64. Names and captions keep their size on screen. A clip with today, strong and world side by side lies in the project files (`workshops/elements/counter-size-zoom.mp4`).

What it costs:

- On the campaign map counters sit on the floor of 15 instead of today's 19. A higher floor is possible, but then they overlap sooner. In golden light the [style guide](../style.md) wants at least 19 for small signs.
- Bodies in a contact fight touch at three counters' distance, so fights and spacing in the close scenes need a second look.
- Every canvas changes, so every canvas is drawn again. If the owner has released an element, that release lapses.
- A tilted camera (look C in [#407](https://github.com/ChrisKre/hannibal-studio/issues/407)) would make size depend on the place in the picture too. The rule holds for the middle of the picture then; it does not stand in the way.

## 2. Named persons on the map

### What blocks Hannibal

| What | Where |
|---|---|
| The stated block is out of date: [#70](https://github.com/ChrisKre/hannibal-studio/issues/70) waits for #66, which was closed on 7 December | issue labels |
| #70 is about effects; the person only stands in a comment there. It needs a story of its own, now [#417](https://github.com/ChrisKre/hannibal-studio/issues/417) | #70 |
| A scene may name `counter.hero`, and the film then draws a plain counter without a word | `src/scene/model.ts:142`, `src/web/frame.ts:501-505`, bug [#415](https://github.com/ChrisKre/hannibal-studio/issues/415) |
| A group in a scene has no field for a name | `src/scene/model.ts` |
| The hero counter and the standards are drawn in code, but only the sheet of signs calls the hero counter | `src/web/signs.ts:327` |
| Portraits and emblems are undecided | [#143](https://github.com/ChrisKre/hannibal-studio/issues/143) |

So it needs a name on the group, one call in the frame, a canvas, a place in the cast list and the editor, and the owner's release. No research, and no portrait, is needed first.

### Options

![Three designs of a named person at four zooms](elements-on-screen/persons.jpg)

| Design | Good | Weak |
|---|---|---|
| **1 Counter with a rim** (built, never used) | Simplest; fits a named troop, such as the Numidians or Hanno's men | From 80 km up it is a counter with a label; a person looks like a unit |
| **2 Standard rising from the counter** | Seen at once at every zoom, close to the owner's own reference with hero banners; uses the standards he already chose; a portrait can take the helmet's place later | Taller, so it can cover what stands north of it |
| **3 Helmet on a gold-rimmed counter** | Compact, clearly not a troop | Tiny on the campaign map; gold already means "secure border" there |

**Recommendation: 2 for persons, 1 for named troops, 3 not.** The helmet is a sign and not a likeness, the same for everyone; the name tells who it is. Hannibal carries it always, and beside him only the one opponent or commander the beat is about, so the picture keeps one main character.

Persons by the number of episodes whose events name them: Hannibal 19, Scipio Africanus 7, Maharbal 4, Mago 4, Gnaeus Servilius 4, Publius Scipio 3; Fabius, Varro, Paullus, Marcellus, Hasdrubal Barca, Syphax and Masinissa 2 each.

## 3. The camp

![Today's camp and three alternatives at 40, 12 and 3 km](elements-on-screen/camp.jpg)

| Design | Good | Weak |
|---|---|---|
| **A Grown camp**: uneven palisade, round and ridge tents as they came | Lively, close to the owner's reference picture of a camp | Small tents blur at 40 km |
| **B Laid-out camp**: ditch, four gates, streets, rows, the general's tent | Says "Roman" at a glance; clear at every zoom | Close to today's square sign, which he does not like |
| **C Simple sign**: three tents, palisade, flag | Reads best from far; cheapest | Seen from the side while the map is seen from above |

**Recommendation: A for Carthage and the Gauls, B for Rome.** The viewer then tells the camps apart by shape as well as by colour. The plan and the size of a camp are invented unless a fact gives them, and `docs/map.md` must say so. The three sides in the picture only show the colours. The larger size close up comes from the "strong" zoom rule.

The catalogue also promises that a camp can `burn` (`src/scene/elements.ts:82`), but nothing draws it.

## 4. What the series needs and does not have

Counted by searching the claims of all facts on each of the 30 episodes' events for words. **This is rough**: it counts words, not pictures, and later episodes have few facts yet, so they are undercounted.

![Sketches of routes, towns, a battle sign and battle lines](elements-on-screen/missing.jpg)

The routes, places and the line-up are sketches, not facts. A green arrow on Carthage's green land needs its cream edge to be seen. A solid edge for what a fact says and a dashed one for a reading repeats what the realm borders already do.

| Rank | Element | Episodes with such facts | Today | Story |
|---|---|---|---|---|
| 1 | Named persons | Hannibal alone 19 | drawn, not usable | [#417](https://github.com/ChrisKre/hannibal-studio/issues/417) |
| 2 | March and sea routes as arrows | 15 (march), 8 (ships) | an arrow the owner does not like | exists: [#222](https://github.com/ChrisKre/hannibal-studio/issues/222), [#243](https://github.com/ChrisKre/hannibal-studio/issues/243) |
| 3 | Camp, better and burning | 14 | disliked | [#418](https://github.com/ChrisKre/hannibal-studio/issues/418) |
| 4 | Town: calm, besieged, stormed, burning | 13 | none | [#419](https://github.com/ChrisKre/hannibal-studio/issues/419); from close: [#144](https://github.com/ChrisKre/hannibal-studio/issues/144) |
| 5 | Strength of an army, as squares | 13 | none | exists: #243, [#244](https://github.com/ChrisKre/hannibal-studio/issues/244) |
| 6 | More peoples: Numidians 10, Greeks and Capua 8, Iberians 7; a marching column for every side | up to 10 | four sides; column for Carthage only | [#420](https://github.com/ChrisKre/hannibal-studio/issues/420) |
| 7 | Letters, envoys, treaties | 10 | none | exists: #243 |
| 8 | Weather: mist, rain, hail, dust | 8 | snow only | [#422](https://github.com/ChrisKre/hannibal-studio/issues/422) |
| 9 | Battle lines that bend and break, crossed swords for a battle | 6, among them the biggest films | single counters | exists: [#303](https://github.com/ChrisKre/hannibal-studio/issues/303), #243 |
| 10 | Archers and slingers | 4 | sign drawn, no element | [#421](https://github.com/ChrisKre/hannibal-studio/issues/421) |
| 11 | Fire with smoke | 3, and burning towns | separate, "okay but not really good" | exists: [#223](https://github.com/ChrisKre/hannibal-studio/issues/223) |
| 12 | Only for one or two episodes: bridge (5, 8), siege engines (13), rockfall (4), oxen with torches (8), gold rings (11), coins (1, 7, 21, 29) | 1 to 4 | none | rockfall in #70, coins in #243; the others when their episode is made |

Order for the work: the pilot needs 1, 2 and 3; Cannae needs 6, 8, 9 and 10; the rest follows its episodes. Roads (7, 8) are ground, so Workshop 4 has them.

`snow`, `falls` (an animal falling) and `highlights` (a glowing line) can be used in a scene but are missing in the catalogue, so nobody can release them ([#423](https://github.com/ChrisKre/hannibal-studio/issues/423)).

## 5. A broken tool found on the way

`npm run elements -- canvas` fails for every element on main, because the canvas server does not serve the folder the page reads its stage from since the film renderer came (`src/scene/canvas.ts:197`, bug [#414](https://github.com/ChrisKre/hannibal-studio/issues/414)). Until it is fixed no canvas can be drawn and nothing released, so it comes before every story here. With one folder added on a scratch copy, the camp's canvas drew again.

## Order proposed

1. Bugs [#414](https://github.com/ChrisKre/hannibal-studio/issues/414) and [#415](https://github.com/ChrisKre/hannibal-studio/issues/415)
2. Zoom rule [#416](https://github.com/ChrisKre/hannibal-studio/issues/416), because it changes how every other element is judged; first the owner's word on formations (#442)
3. Persons [#417](https://github.com/ChrisKre/hannibal-studio/issues/417) and camp [#418](https://github.com/ChrisKre/hannibal-studio/issues/418), then arrows (#222), for the Rhône film
4. For Cannae: battle lines (#303), peoples #420, archers #421, weather #422
5. Towns #419 when the first episode with a siege is made; #423 whenever the catalogue is open

## Questions for the owner

1. **How strongly do counters grow when the camera comes closer?** Gentle, strong (recommended) or true to the ground. Blocks #416. **Rests** while the formations (#442) are explored.
2. **How does a main person look?** Design 1, 2 (recommended) or 3. The helmet stands until portraits are decided in #143. Blocks #417.
3. **Who gets a standard?** Recommended: Hannibal always, beside him only the one opponent or commander the beat is about.
4. **Which camp?** A for Carthage and the Gauls with B for Rome (recommended), or one design for all. Blocks #418.
5. **What colours do further peoples get?** Recommended: contingents and allies (Numidians and Iberians in Hannibal's army, Rome's Italian allies) keep their empire's colour and get a sign or name of their own; only powers that act for themselves (Syracuse, Macedon, the Numidian kings) get a colour. Blocks #420.
6. **Is the order in the table right,** or is something further down needed sooner?

## How it was made

- **Measured:** the sizes, the share of frozen zoom, the overlaps and the widths, from the scene files with a throw-away script; the counts per episode, by word search.
- **Drawn:** all pictures with the film's own renderer in the painted look, on a scratch copy of main at `a06a322` with mock drawing code. The camp's row "today" and the counters' row "today" are the code as it is.
- **Assumed:** 600 m for the world rule, the limits of the hybrid rules and every mock design are my choices.
- **Not measured:** the time to draw a frame (Workshop 1). The pictures were not drawn in golden light or at night, and the overlap count leaves out names and camps.
- Full-size pictures, the clip and the mock code are in the project files under `workshops/elements/`; they are not in git.
