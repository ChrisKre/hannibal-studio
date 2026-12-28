# Design topic: cities and places over the 30 episodes

**Status: decided 28 December 2026, all as recommended ([log](../decisions/2026-12.md#28-december-2026-places-over-time-cities-in-the-land-troops-in-the-terrain)), except the borders that show the relation ([#528](https://github.com/ChrisKre/hannibal-studio/issues/528)), which wait for an episode about a border.** Workshop B of [#503](https://github.com/ChrisKre/hannibal-studio/issues/503), 27 December 2026. Already decided: a city's size on the campaign map is its historical importance and changes only with a fact; the story controls whether it is hidden, visible, named, lit or enlarged. What is built stands in the table of stories. The pictures come from a throw-away copy of the studio.

## Which places the series needs

Read from the [series plan](../../content/series/plan.json) and the episodes. Places fall into seven jobs:

| Job | Places (episodes) | What the map needs |
|---|---|---|
| Capital | Rome (3, 7, 8, 16, 18), Carthage (3, 11, 29) | Own model, built |
| City that is besieged or changes hands | Saguntum (2), Capua (11, 17), Syracuse (13), Tarentum (14, 20), New Carthage (19) | Own model, built; states |
| Town with one job in the story | Placentia, Cremona (5, 6), Geronium (8), Cannae as a store (9), Utica (25), the Taurini's town (5) | A general piece |
| Harbour, landing | Lilybaeum, the Rhône mouth, Massalia (4), Africa (25) | A general piece |
| Camp | 4, 6, 8, 9, 10, 16, 17, 23, 25, 28 | The camp sign ([#418](https://github.com/ChrisKre/hannibal-studio/issues/418)) |
| Place of an oath or a speech | The altar (1), Juno Lacinia (24), the council of Carthage (3, 11, 29) | A name on the map; the scene itself is close or an adventure picture |
| Pass, ford, narrow way | Rhône, Alps, Trasimene, Metaurus | Ground, not a piece: workshop C |

**Size and job are two things.** Size answers "how important", shape answers "what is it". Three sizes stay as decided. The eight cities with a model of their own are enough: each other place is on screen in one or two episodes, so four general pieces serve them all.

![Walled town, Roman colony, harbour town, hill village, burnt town](places-over-time/general-places.jpg)

The harbour and the square colony read at once. The hill village is still too bare, and the burnt town needs smoke before it reads as burnt; both are first drafts.

### The holder's colour is too small today

Today only one roof and the line under the name show who holds a city. When the name is hidden, hardly anything is left. With the ground under the city in the holder's colour, the change is visible without a word:

![A city today and with coloured ground](places-over-time/coloured-ground.jpg)

## Cities that change with the story

### One city through the war

![Capua in 217, 216, 212 and 211 BC](places-over-time/capua-over-the-war.jpg)

Colour shows who holds it, the ring shows the siege, size shows its weight. In the last picture Capua is smaller because Rome took its self-government. **That needs a fact before it may be drawn**; so do the siege lines. The project has facts only for the change to Hannibal (`capua-treaty`) and the surrender (`capua-surrenders`).

### Two questions that must stay apart

| | What was true | What the viewer sees |
|---|---|---|
| Example | From 216 BC Capua is Hannibal's; from 211 BC Rome's | In episode 11 Capua appears, large and named; in episode 12 small, without a name |
| Follows | History | The storytelling |
| Lives in | The **event**: "Capua goes over to Hannibal" says that it changes Capua's holder | The **scene** |
| Written by | Research, with facts, judged by the fact-verifier | The scene designer; the series plan says where a place is introduced |
| Changes when episodes are reordered | Never | Is worked out again |

![Hidden, visible, named, lit, large](places-over-time/what-the-viewer-sees.jpg)

### Opinion: link cities to events, not to episodes and not to years

The owner asked whether city entities and their facts should be linked to the timeline. **Yes, through the events.** An event already has its facts, its place, its date and its position in the story order. It needs one more line, for example:

```json
"changes": [{ "place": "capua", "holder": "carthage", "facts": ["capua-treaty"] }]
```

The entity only says how the city stood at the beginning of the series. Everything in between follows from the events. There is no second list to keep in step.

Two simpler ways were tested against all 30 episodes and five cities ([test](../../scratch/cities/truth.ts), 150 cases):

- **By year** is wrong in 10 of 150. Capua would already be Hannibal's in the episodes before and during the battle of Cannae (9, 10), and it goes over only after it (11).
- **By episode number** breaks because the series goes back in time: episode 15 starts in 218 BC, six years before the end of episode 14. Capua must be Roman again on the map there.

The same test shows what the code does now. It has the sides written into it by hand: Capua stays Roman through its whole time with Hannibal, New Carthage stays Carthaginian after Scipio takes it, and Saguntum stays Carthaginian after Rome gets it back in 212 BC. In 219 BC the city is never seen falling. The Rhône film plays in 218 BC, where all of this is right.

### What earlier episodes have shown

This is worked out from the scenes in the order of the episodes, never written down by hand. Reordering two episodes then cannot leave a wrong note behind. The [series plan](../../content/series/plan.json) already says where someone or something is introduced and what a later episode recalls.

### What the check would find

1. **Error:** a scene shows a holder or state that is not true at its moment. A scene cannot set a holder at all; it only names the event it plays after.
2. **Error:** two events contradict each other, or a change has no fact.
3. **Error:** the coloured area and the city in it have different sides, unless a fact says so.
4. **Warning:** a city is large or named before the episode that introduces it.
5. **Warning:** the map goes back in time without a year on screen.
6. **Warning:** an episode recalls something about a place that no earlier episode showed.

### The main drawback

Every change needs its event and its fact first, so a map of 212 BC cannot be drawn before Research has read about it. In the five cities tested, 4 of 14 holders have no fact: Capua and Tarentum before they change sides, Syracuse's change in 214 BC and Rome's return to Saguntum. Known in general, not yet read in the project's sources.

## Cities look pinned on the map

The owner's remark of 27 December, and he is right. The cities are 3D models, but they are tiny and low, seen almost straight from above, paler than the land, without surroundings, and their name with its coloured bar is larger than they are.

![Rome and Capua, today above, a test below](places-over-time/cities-grounded.jpg)

Decided and built on 28 December, with softer fields and smooth roads: the model about 1.75 times larger and clearly taller, walls in the land's colours, fields, farmsteads and roads around it, a smaller name without the bar, and the holder shown by the ground (question 4). Drawbacks: cities take more room next to the armies, and the size decided on 26 December changes. Fields and farmsteads are invented and belong on the list of [what no fact backs](../features/map-and-terrain/formats.md#what-no-fact-backs). In the test the fields are too bright and the roads too jagged.

## Borders that show the relation

Also asked for by the owner: is the neighbour hostile, neutral or friendly?

![Hostile, neutral and friendly border](places-over-time/borders.jpg)

Proposal ([#528](https://github.com/ChrisKre/hannibal-studio/issues/528)): **hostile** is two rows facing each other with stakes and a few watchtowers, **neutral** one plain row, **friendly** two low rows with roads through. Shown only while the story is about that border, and fed by the events like the holders of cities. Two limits: gaps in a border already mean "not sure", so a friendly gap needs a visible road. And we know of no source for a guarded line of towers along a border, so they are a sign and not a claim.

More that would help, in this order: borders that move when land changes hands, rivers as borders where a source says so (the Ebro), forts and colonies at the edge (Placentia, Cremona), names of the realms on the land.

## Proposed stories

| Order | Story | First needed by |
|---|---|---|
| 1 | [#521](https://github.com/ChrisKre/hannibal-studio/issues/521) A scene says which places are hidden, visible, named, lit or large; coloured ground under a city (**built 28 December**) | The Rhône film: its map names every city in view, also those the voice never mentions |
| 2 | [#522](https://github.com/ChrisKre/hannibal-studio/issues/522) Events say what they change; the map and the check read it | Episode 2, Saguntum |
| 3 | [#523](https://github.com/ChrisKre/hannibal-studio/issues/523) Facts for the missing holders and Capua's siege | Episodes 11 to 17 |
| 4 | Four general pieces and the states besieged, taken, burnt (widens [#419](https://github.com/ChrisKre/hannibal-studio/issues/419)) | Episode 2 for the states, 5 for the pieces |

The realms for every year ([#202](https://github.com/ChrisKre/hannibal-studio/issues/202)) should read the same events as story 2, so that areas and cities cannot drift apart.

## Questions for the owner

1. **Link cities to the events of the story?** Recommended: yes. Drawback: no change on the map without an event and a fact.
2. **Keep "what was true" and "what the viewer sees" apart,** with scenes unable to change a holder? Recommended: yes. Drawback: a deliberately simplified map is not possible without a note.
3. **Eight own models, four general pieces for all other places?** Recommended: yes. Drawback: small towns look alike; the name tells them apart.
4. **The ground under a city in the holder's colour?** Recommended: yes. Drawback: more strong colour on the map, next to the armies.
5. **Order:** story 1 now for the Rhône film, 2 to 4 with episode 2? Recommended: yes. Drawback: until then the map is right only for 218 BC.

## Not verified

- The general pieces were looked at from one distance, on one spot, without a moving film.
- The outlines of all cities are invented, as before ([map](../features/map-and-terrain/formats.md#what-no-fact-backs)).
- The table of places follows the present outlines; episodes without a script may still change.
- Syracuse and Massalia still have no colour of their own ([campaign map](../features/campaign-map/proposal.md#smaller-questions)); Syracuse needs one by episode 13.
