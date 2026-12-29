# Campaign map: what is open

Nothing here is decided. A point that is settled moves into the [README](README.md).

## How the toolkit is used and built

The set of tools and the rule that keeps it calm are decided ([README](README.md#the-toolkit)); **everything below is a proposal, and building it waits for the owner's word**. Discussion: [#243](https://github.com/ChrisKre/hannibal-studio/issues/243), questions: [#244](https://github.com/ChrisKre/hannibal-studio/issues/244).

### Reusable: one tool, many scenes

1. **Drawn once.** A tool is one drawing function in the studio. Its look (size, colour, how fast it comes and goes) stands once in `data/block-style.json`. When the owner wants it finer, it changes there and in every scene.
2. **Named in a scene.** The scene file says only which tool, when, where, with which words and by which facts.
3. **In the catalogue.** Each tool is an [element](../storyboard-and-elements/README.md) with a test picture, and the owner releases it before a film uses it, like every element.

What works today is already used this way: a banner, a spotlight or a date plate is a few lines in a scene file.

### What the agent writes

What exists keeps its own words: `texts`, `arrows`, `cities`, `spotlights`, `realms`, `moods`, and `groups` with `men` and `leader` ([scenes](../scenes/formats.md#scenes-contentscenesidjson)). **All new signs share one list, `signs`,** so that the check, the timeline and the editor learn them once and not thirty times. An invented example of the form:

```json
"signs": [
  { "id": "gesandte", "sign": "letter", "from": "rom +1", "to": "rom.end",
    "way": ["placentia", "crossing"], "facts": ["magalus-and-the-boii"] },
  { "id": "irrtum", "sign": "thought", "from": "rom +4", "to": "rom.end",
    "on": { "group": "scipio" }, "words": "Hannibal ist noch weit weg.",
    "source": "Polybios 3,41", "facts": ["scipio-thinks-hannibal-far"] }
]
```

- **Every sign has** `id`, `sign`, `from`, `to`, and `facts` or `assume`. The `id` never changes, so that notes and corrections hold on to it. Some have `words`, a `way`, or a field of their own.
- **Every sign hangs on one thing:** a free place, an army, a city, or a corner of the picture. That decides what a drag does.
- **Numbers come from facts.** A sign shows a figure only if a fact it names gives it.
- **`npm run check` would warn** when two signs begin in one sentence, when a fourth stands at the same time, and at the third sidebar of an episode. What is simply true on the map (banners, armies, cities, borders, siege rings, scars, the date plate, fog, night) does not count as a sign. *This line between sign and state is our reading.*

The way through the workflow: the script marks the moment in words ([below](#how-a-script-marks-a-map-moment)), the storyboard shows it as a picture, the scene designer writes the entry, the owner corrects it in the editor.

### What the owner changes in the editor

| | Today | With the list `signs` |
|---|---|---|
| **Find it, click it, leave a note** | Texts, arrows, spotlights and every other thing of a scene | Every sign, under "Zeichen" on the timeline |
| **Move it** | Texts, arrows, strikes, places and armies by dragging | A sign on a free place; a letter's way by its points, like a march. One that hangs on an army or a city goes with it, and the editor says so |
| **Earlier, later** | Every thing with a time | All |
| **Change its words, delete it** | No ([#392](https://github.com/ChrisKre/hannibal-studio/issues/392)); only an army's marches can be deleted | Yes, once #392 is built. If the words hold a number, the editor asks whether the facts still hold |
| **Add one** | Marches, camera keys; no signs ([#395](https://github.com/ChrisKre/hannibal-studio/issues/395)) | Later, with #395; until then a note asks the agent |
| **Numbers, the source, who holds what** | Shown, not changed: they come from facts and events | The same; so are the fields only one kind of sign has, until a tool needs a control of its own |

The editor side was read against the code on 29 December. To be clickable, a sign must say where it is in the picture, with several points for a line or an area.

What the owner changes is locked and the agent leaves it, as everywhere in the [editor](../scene-editor/README.md#rules).

### Tool by tool

"Like every sign" means: move where it stands on a free place, earlier or later, words, delete.

| Tool | The agent writes | In the editor | Step |
|---|---|---|---|
| Date plate | `texts`, `counter` (works) | Move and time (works); words with #392 | – |
| Commander's banner | `leader` on an army (works) | Large, small, hidden (works) | – |
| The army is the arrow | A `march` in `intents` (works); its trail comes by itself | Pull the way (works) | 2 |
| Spotlight | `spotlights` (works) | Time (works) | – |
| Night | `moods` (works) | Time (works) | – |
| Name of a land | `signs`: `region`, words, place | Like every sign | 1 |
| Small label for a word | `signs`: `word`, words, the thing it explains | Like every sign | 1 |
| Card for a new person | `signs`: `intro`, person, up to three lines, each with its fact | Like every sign | 1 |
| One big number | `signs`: `number`, the fact, a word for it | Like every sign, but not the number | 1 |
| Card with the source | `signs`: `source`, words, the passage | Like every sign, but not the passage | 1 |
| Thought cloud, speech bubble | `signs`: `thought` or `speech`, who, words, the source | Like every sign | 1 |
| The question | `signs`: `question`, words | Time, words | 1 |
| Fleet with a wake | A `march` of ships (works); the wake comes by itself | Time | 2 |
| Arrow for a plan | `arrows` with `plan: true`, a way of several points | Pull its points | 2 |
| Letter or envoys on the way | `signs`: `letter`, `way` | Pull its points | 2 |
| Race against each other | `signs`: `race`, two armies, the fact for the gap | Time | 2 |
| Fog | `fog`: whose view, from when, what lifts it | Time | 2 |
| Small map in the corner | `signs`: `inset`; the frame follows the camera | Corner, time | 2 |
| Stones for days | `signs`: `days`, the march, the fact that counts them | Time | 3 |
| Height of the way | `signs`: `profile`, the route; heights come from the map | Corner, time | 3 |
| Several possible ways | `signs`: `ways`, each with its facts and how sure it is | Pull points, time | 3 |
| Snow and storm | `snow` (in the format, not drawn) | Time | 3 |
| Crossed swords | `signs`: `battle`, the event; name and year come from it | Time | 4 |
| Scars that stay | Nothing: they follow from the events | Hide in this scene | 4 |
| Two commanders face each other | `signs`: `faceoff`, two armies; numbers from their facts | Time | 4 |
| Field of losses | `signs`: `losses`, the fact | Time | 4 |
| Two versions side by side | `signs`: `versions`, two facts that disagree | Time, words | 4 |
| Sidebar | `signs`: `sidebar`, a title, three to five rows, each with its fact | Time, title | 4 |
| Ribbon of the years | `signs`: `ribbon`; the year comes from the realms | Time | 4 |
| Siege ring | Nothing: a state of the city, from events ([below](#cities-through-the-war)) | Like the city | 5 |
| Land changes sides | `realms` with `after` (works); new: the place it spreads from | Time (works) | 5 |
| A city wavers | `signs`: `waver`, the city, the fact, how it ends | Time | 5 |
| Bond between allies | `signs`: `bond`, two sides, the event | Time | 5 |
| Coins | `signs`: `coins`, from and to, the fact | Like every sign | 5 |
| Two places at once | Two scenes and a time | Time | When needed |
| Dive in and pull out | `camera` (works inside one map); into a close stage: [#262](https://github.com/ChrisKre/hannibal-studio/issues/262) | Camera keys (work) | With #262 |

### Suggested order

A step is built for a film that needs it, and only the tools its storyboard asks for.

| Step | What | First needed by |
|---|---|---|
| **1. The list, and signs made of words** | `signs` in the scene file, the check, the editor's layer; before the first sign, change and delete in the editor ([#392](https://github.com/ChrisKre/hannibal-studio/issues/392)), as the [editor's proposal](../scene-editor/proposal.md#the-order-of-building) recommends too; then name, label, card, number, source, bubble, cloud, question. One plate drawn several ways, so the cheapest eight | The Rhône half of episode 4 |
| **2. What moves on the map** | Trail, wake, dashed plan, letter, race, fog, small map | The Rhône half of episode 4 |
| **3. The mountains** | Stones for days, height, possible ways, snow | The Alps, episode 4 |
| **4. The great battles** | Swords, scars, face-off, losses, two versions, sidebar, ribbon | Cannae, episode 10 |
| **5. The cities change sides** | Siege ring, spreading colour, wavering city, bond, coins | Capua, episodes 11 to 17 |

### Questions for the owner

1. **What may a speech bubble say?** *Recommended:* only what a source reports, in German; quotation marks only for direct speech in the source; the source's name small under the bubble; a reported belief as a thought cloud.
2. **Start step 1?** *Recommended:* yes, with the tools the Rhône storyboard asks for.

Our proposals on the page, not decided: one thing moves at a time (the camera [stands still](README.md#the-camera-stands-still) already); words stand at the place, not in a sidebar, unless three or more things are compared; at most six words on a label and twenty on a card, never the narrator's sentence; panels keep fixed corners; an episode takes about eight tools.

**Not wanted:** funny invented lines, arrows for movements no fact gives, swords at places no source names.

**Later ideas:** season by snow line and light, fields that turn brown behind the army, the same map as Rome and as Hannibal see it, storms that close the sea.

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

The rules stand in the [README](README.md#cities), and the holders follow the events since #522; here is what is still to be made. The pictures are tests.

![Capua in 217, 216, 212 and 211 BC](evidence/capua-over-the-war.jpg)

Colour shows who holds the city, the ring shows the siege, size shows its weight. In the last picture Capua is smaller because Rome took its self-government (`livy-capua-city-without-a-state`). The siege lines are a double ditch and rampart with forts between, dug by three armies (`livy-capua-ringed-by-three-armies`, `livy-capua-double-ring`).

| Order | What | First needed by |
|---|---|---|
| 1 | Facts for the holders and for Capua's siege: collected ([#523](https://github.com/ChrisKre/hannibal-studio/issues/523)). Open: the year Saguntum came back to Rome, and Tarentum's year, on which Livy's own sources disagree | Episodes 11 to 17 |
| 2 | [#419](https://github.com/ChrisKre/hannibal-studio/issues/419): the states besieged, taken and burnt, and four general pieces | Episode 2 for the states, 5 for the pieces |

What earlier episodes have shown is worked out from the scenes in the order of the episodes, never written down by hand.

**What the check should find**

1. **Error:** a scene shows a holder or state that is not true at its moment. A scene only names the event it plays after.
2. **Error:** the coloured area and the city in it have different sides, unless a fact says so.
3. **Warning:** a city is large or named before the episode that introduces it.
4. **Warning:** the map goes back in time without a year on screen.
5. **Warning:** an episode recalls something about a place that no earlier episode showed.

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
| Pass, ford, narrow way | Rhône, Alps, Trasimene, Metaurus | Ground, not a piece ([encounters](../encounters/README.md)) |

![Walled town, Roman colony, harbour town, hill village, burnt town](evidence/general-places.jpg)

First drafts: the harbour and the square colony read at once, the hill village is too bare, and the burnt town needs smoke.

## Borders that show the relation

*Not decided; it waits for an episode about a border* ([#528](https://github.com/ChrisKre/hannibal-studio/issues/528)).

![Hostile, neutral and friendly border](evidence/borders.jpg)

**Hostile** is two rows facing each other with stakes and a few watchtowers, **neutral** one plain row, **friendly** two low rows with roads through. Shown only while the story is about that border, and fed by the events like the holders of cities. Two limits: gaps in a border already mean "not sure", so a friendly gap needs a visible road. And we know of no source for a line of towers along a border, so they are a sign and not a claim.

More that would help, in this order: borders that move when land changes hands, rivers as borders where a source says so (the Ebro), forts and colonies at the edge (Placentia, Cremona), names of the realms on the land.

## Realms through the war

Areas and cities follow the same events ([README](README.md#the-map-over-time)); what is missing are the events. A routine that keeps them in step with the facts is story [#202](https://github.com/ChrisKre/hannibal-studio/issues/202).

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
