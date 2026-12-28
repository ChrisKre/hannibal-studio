# Campaign map: what is open

Nothing here is decided. A point that is settled moves into the [README](README.md).

## Signs that tell the story

Discussion: [#243](https://github.com/ChrisKre/hannibal-studio/issues/243); the questions: [#244](https://github.com/ChrisKre/hannibal-studio/issues/244); a style sheet for arrows and signs: [#222](https://github.com/ChrisKre/hannibal-studio/issues/222). Decided is only the approach (8 December): a shared toolkit, no fixed structure, and no sign without a fact.

| Sign | Tells | Needs | Moves |
|---|---|---|---|
| **Zoom to a place, and out again** ([#262](https://github.com/ChrisKre/hannibal-studio/issues/262)) | "Now it happens here"; "and meanwhile, elsewhere" | A place on the stage | The camera dives and changes over to the close stage |
| **Arrow on land or at sea** | A plan, or an overview of several armies | Facts for start, end and stations | Grows along the route; solid where a fact fixes the way, dashed for a reading, dotted where sources disagree |
| **Two armies meet** | A fight took place | A fact that they fought | The two units meet and push; what stays behind is the battle mark |
| **Crossed swords** | A battle or fight happened here | A fact for the fight and its place | Drop in with a plate for name and year; large for a battle, small for a skirmish |
| **Speech bubble** | Somebody said something | A source that reports the speech | Springs from the portrait square or round piece |
| **Thought cloud** | Somebody believed or planned something | A source that reports the belief | The same, as a cloud |
| **Letter or envoys** | A message, an embassy, a treaty | A fact that names it | Travels along a thin line, and shows how slowly news moved |
| **Gold coins** | Pay, tribute, bribes | A fact that money changed hands | Stack up or travel |

**Not wanted:** funny invented lines, arrows for movements no fact gives, swords at places no source names.

**Questions for the owner**

1. **What may a speech bubble say?** *Recommended:* only what a source reports, in German; quotation marks only for direct speech in the source; the source's name small under the bubble; a reported belief as a thought cloud.
2. **One style sheet for all these signs?** *Recommended:* yes, several designs each on the campaign map, to pick from.

Settled since the questions were written: an army's own blocks show its strength, and the portrait square does the work of the hero banner.

**Later ideas, each decided when a video needs it:** season by snow line and light, a stone on the trail for each day, fields that turn brown behind the army, stripes that grow on a city about to change sides, the same map as Rome and as Hannibal see it, storms that close the sea.

## How a script marks a map moment

*Proposal.* A beat can carry one `map` entry. The screenwriter writes it in words, the map designer checks and builds it:

```json
"map": {
  "stage": "campaign",
  "year": 218,
  "camera": "from Iberia to the Rhône, then dive to the river",
  "tools": [
    { "tool": "route", "who": "hannibal", "from": "new-carthage", "to": "rhone-crossing-place", "via": ["ebro", "pyrenees"], "facts": ["polybius-march-distances"] }
  ]
}
```

Every tool names its facts and may show only what they say. `npm run check` could test that the tool exists and the places are on the stage; whether the facts say it stays with the fact-checker.

**Map moments the Rhône half could carry**

| Where | Moment | Facts |
|---|---|---|
| Opening of `der-fluss` | The army marches from New Carthage over the Ebro and the Pyrenees to the Rhône and gets smaller; the camera dives at the river | `army-at-the-ebro`, `army-over-the-pyrenees`, `polybius-march-distances` |
| `rom` | Scipio sails with sixty ships from Pisa to Massalia; a thought cloud: Hannibal is still far away. Both are in the picture, so the viewer sees that he is wrong | `scipio-lands-at-massalia`, `scipio-thinks-hannibal-far`, `scipio-consul` |
| `boote` | Coins only if a source says that Hannibal bought the boats | `dugout-canoes` is not enough |
| After the crossing | Envoys come from the Po valley and speak to the army | `magalus-and-the-boii`, `celts-speak-to-the-army` |
| Scipio marches up | A small fight: 500 Numidian against 300 Roman horse | `first-skirmish-at-the-rhone`, `goldsworthy-skirmish-claims` |
| End of the half | Hannibal turns up the river; Scipio comes three days late; his army sails to Spain, he himself goes back | `army-at-the-rhone`, `march-away-from-the-sea`, `scipio-three-days-late`, `gnaeus-sent-to-iberia`, `livy-scipio-to-genua` |

## Cities through the war

*Decided on 28 December, not built.* The rules stand in the [README](README.md#cities); here is what is still to be made. The pictures are tests.

![Capua in 217, 216, 212 and 211 BC](evidence/capua-over-the-war.jpg)

Colour shows who holds the city, the ring shows the siege, size shows its weight. In the last picture Capua is smaller because Rome took its self-government (`livy-capua-city-without-a-state`). The siege lines are a double ditch and rampart with forts between, dug by three armies (`livy-capua-ringed-by-three-armies`, `livy-capua-double-ring`).

| Order | What | First needed by |
|---|---|---|
| 1 | [#522](https://github.com/ChrisKre/hannibal-studio/issues/522): an event says what it changes, and the map and the check read it | Episode 2, Saguntum |
| 2 | Facts for the holders and for Capua's siege: collected ([#523](https://github.com/ChrisKre/hannibal-studio/issues/523)). Open: the year Saguntum came back to Rome, and Tarentum's year, on which Livy's own sources disagree | Episodes 11 to 17 |
| 3 | [#419](https://github.com/ChrisKre/hannibal-studio/issues/419): the states besieged, taken and burnt, and four general pieces | Episode 2 for the states, 5 for the pieces |

**How an event says it.** The entity only says how the city stood at the beginning of the series:

```json
"changes": [{ "place": "capua", "holder": "carthage", "facts": ["capua-treaty"] }]
```

What earlier episodes have shown is worked out from the scenes in the order of the episodes, never written down by hand.

**What the check should find**

1. **Error:** a scene shows a holder or state that is not true at its moment. A scene only names the event it plays after.
2. **Error:** two events contradict each other, or a change has no fact.
3. **Error:** the coloured area and the city in it have different sides, unless a fact says so.
4. **Warning:** a city is large or named before the episode that introduces it.
5. **Warning:** the map goes back in time without a year on screen.
6. **Warning:** an episode recalls something about a place that no earlier episode showed.

**The drawback:** a map of 212 BC cannot be drawn before Research has read about it.

### Which places the series needs

From the [series plan](../../../content/series/plan.json) and the episodes; it may change with episodes that have no script yet.

| Job | Places (episodes) | What the map needs |
|---|---|---|
| Capital | Rome (3, 7, 8, 16, 18), Carthage (3, 11, 29) | Own model, built |
| City that is besieged or changes hands | Saguntum (2), Capua (11, 17), Syracuse (13), Tarentum (14, 20), New Carthage (19) | Own model, built; states |
| Town with one job in the story | Placentia, Cremona (5, 6), Geronium (8), Cannae as a store (9), Utica (25), the Taurini's town (5) | A general piece |
| Harbour, landing | Lilybaeum, the Rhône mouth, Massalia (4), Africa (25) | A general piece |
| Camp | 4, 6, 8, 9, 10, 16, 17, 23, 25, 28 | The camp sign ([#418](https://github.com/ChrisKre/hannibal-studio/issues/418)) |
| Place of an oath or a speech | The altar (1), Juno Lacinia (24), the council of Carthage (3, 11, 29) | A name on the map; the scene itself is close or an adventure picture |
| Pass, ford, narrow way | Rhône, Alps, Trasimene, Metaurus | Ground, not a piece ([troops in the terrain](../../design/troops-in-terrain.md)) |

![Walled town, Roman colony, harbour town, hill village, burnt town](evidence/general-places.jpg)

First drafts: the harbour and the square colony read at once, the hill village is too bare, and the burnt town needs smoke.

## Borders that show the relation

*Not decided; it waits for an episode about a border* ([#528](https://github.com/ChrisKre/hannibal-studio/issues/528)).

![Hostile, neutral and friendly border](evidence/borders.jpg)

**Hostile** is two rows facing each other with stakes and a few watchtowers, **neutral** one plain row, **friendly** two low rows with roads through. Shown only while the story is about that border, and fed by the events like the holders of cities. Two limits: gaps in a border already mean "not sure", so a friendly gap needs a visible road. And we know of no source for a line of towers along a border, so they are a sign and not a claim.

More that would help, in this order: borders that move when land changes hands, rivers as borders where a source says so (the Ebro), forts and colonies at the edge (Placentia, Cremona), names of the realms on the land.

## Realms through the war

Today there is one state, 218 BC. A routine that keeps the realms of every year in step with the facts is story [#202](https://github.com/ChrisKre/hannibal-studio/issues/202). It should read the same events as the cities, so that areas and cities cannot drift apart.

| Years BC | What changes |
|---|---|
| 218 | The start: Roman Italy, Sicily, Sardinia and Corsica; Carthage's Africa and Barcid Spain; the Gauls of the Po valley against Rome |
| 216 | After Cannae, Capua and many towns of the south go over |
| 214 to 212 | Syracuse changes side and falls; Tarentum is taken |
| 211 to 209 | Capua is retaken; New Carthage falls to Scipio |
| 206 | Carthage loses Spain |
| 204 to 202 | Scipio in Africa; Syphax and Masinissa |

*Not checked against facts: a list of what to research.*

**Proposed way**

- **A change follows an event, not a date.** "Capua goes over" is an event; the side is a fact on the city that starts there; the map recolours when the scene reaches the event. A side already can be stored so ([entities](../facts-and-library/formats.md#entities-contententitiesidjson)).
- **It is as exact as its source:** a day only where one gives the day. For the towns after Cannae, Livy (22.61) says only that they went over after the battle.
- **Peoples of their own** (Gauls of the Po valley, Celtiberians, the Numidian kingdoms, Macedon) stay without a colour until they matter ([#420](https://github.com/ChrisKre/hannibal-studio/issues/420)).
- **Where readers disagree** (how far inland Carthage ruled in Africa, the inland edge of Barcid Spain), the edge has wide gaps and the script says so.

**Where the claims come from:** Polybius 1 to 3, Livy 21 to 30, Appian, and the owner's books for the modern reading.

**Where the shapes come from:**

| Source | Gives | Licence |
|---|---|---|
| Our own heights and coast | Islands, coasts, rivers, ridges | As our inputs |
| Pleiades | Places and rough regions of many peoples | CC BY 3.0 |
| Ancient World Mapping Center geodata | Ancient coastlines and regions; which political layers exist for this century is not checked | ODbL |
| Old atlases (Shepherd, Kiepert, Spruner-Menke) | Maps of the whole period, older scholarship | Public domain; the owner would have to upload scans |
| The Barrington Atlas and the maps in the owner's books | A reading to cite | Under copyright: read, never traced into the picture |

## Smaller questions

- How strongly units grow when the camera comes closer ([#416](https://github.com/ChrisKre/hannibal-studio/issues/416)).
- The colours of further peoples and of Syracuse and Massalia.
