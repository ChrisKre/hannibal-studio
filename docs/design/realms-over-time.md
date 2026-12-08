# Design topic: realms coloured on the campaign map, over time

**Status: open.** Nothing here is decided. Tracked by the discussion issue [#199](https://github.com/ChrisKre/hannibal-studio/issues/199). Agents add findings here; they do not build on the ideas or decide them.

## What the owner asked

8 December 2026, with a still from a reference channel: Rome's lands in red and Carthage's in another colour, filled over the campaign map, with labels and standards on top. He asks what it takes to be historically correct, how to track it over time, whether it is a layer of its own, and what else is needed.

Earlier notes: political colour fills were among his reference-look wishes on 6 December (`docs/style.md`); the library design ([book-ingest-and-fact-labels](book-ingest-and-fact-labels.md#images-and-maps)) already says a modern map is a reading, not a witness, and that two modern maps of 218 BC disagree on Carthage's Africa.

## What "historically correct" can mean here

No ancient writer draws a border. Polybius and Livy say that a place or a people **belonged to**, **was allied with**, **paid tribute to** or **went over to** a side, at a time. So the map cannot be correct line by line; it can be correct **claim by claim**, with the shape between the claims marked as our drawing.

| Layer of truth | Example | Where it comes from | How it is shown |
|---|---|---|---|
| **Claim**: a place or people and its side at a time | Sicily a Roman province after 241; Saguntum allied with Rome in 219; Capua goes over to Hannibal in 216 | A fact with its passage, like any other | Firm colour |
| **Area**: the ground that claim covers | Sicily is easy (the island); "the Libyans under Carthage" or "Barcid Spain" is not | Our coast and heights; a people's area from a gazetteer (Pleiades regions) or a scholar's map, as interpretation | Firm where the edge is the sea; soft or hatched where it is a guess |
| **Dispute**: readers disagree | How far inland Carthage ruled in Africa; Barcid Spain's inland edge; the Ebro and Saguntum | Two passages or two scholars | Both drawn, or the uncertain band faded, and the script says so |

The rule from the owner (everything without a fact is written down) applies: every area names its claims, and where the shape is ours it goes into [What no fact backs](../map.md#what-no-fact-backs).

## Kinds, not just two colours

The reference shows two colours. The war needs a few more, each a fill style:

- **Ruled**: Roman provinces (Sicily, Sardinia and Corsica), Carthage's home territory in Africa, Barcid Spain.
- **Allied or subject**: Rome's Italian allies, Carthage's Libyan and Spanish subjects, Massalia with Rome. Same colour, lighter or hatched.
- **Independent or hostile to both**: Gauls of the Po valley (Boii, Insubres), Celtiberians, the Numidian kingdoms (Syphax, Gala and later Masinissa), Macedon. Neutral, or a colour of their own when they matter.
- **Going over**: a place whose side changes in the scene (Capua 216, Tarentum 212, New Carthage 209). This is where the layer earns its keep.

Colours: Rome red and Carthage Tyrian purple, as the style guide already has for the counters (the reference uses green; ours is decided).

## Time

Each claim carries `from` and `to` (a year, or an event in the fact base); the layer draws what holds at the scene's date. Snapshots the series needs, roughly:

| Date | What changes |
|---|---|
| 218 BC | The start: Roman Italy, Sicily, Sardinia-Corsica; Carthage's Africa and Barcid Spain; the Po valley Gauls hostile to Rome; Roman colonies at Placentia and Cremona |
| 216 | After Cannae: Capua and many towns of the south go over |
| 214-212 | Syracuse changes side and falls; Tarentum taken |
| 211-209 | Capua retaken; New Carthage falls to Scipio |
| 206 | Spain lost to Carthage |
| 204-202 | Scipio in Africa; Syphax and Masinissa |

A change can be animated with the ink spread from the effects mock-ups ([painted-look-and-effects](painted-look-and-effects.md)): the colour runs from the town that went over, faster along valleys.

## As a layer

Yes, a layer of its own, `realms`, on the campaign stage first (closer stages rarely need it). Proposed place in the order: above ground and rivers, below path, woods and signs, multiplied into the ground so relief still shows through, with a lighter edge at a frontier. Its own fade, so a scene can bring it in and out.

Data (a proposal): areas as lon/lat polygons, independent of a stage, clipped to the studio's own coast when drawn. Each area: `side`, `kind`, `from`, `to`, `facts` (the claims), `drawn_from` (what the shape follows: island, people's area, a scholar's map as interpretation, with licence), `edge` (`firm`, `approximate`, `disputed`).

## What else is needed

1. **Research first**: a list of allegiance claims for 218 BC, each as a fact (perhaps 15-25). Many are already near the fact base (Saguntum, the Ebro, Capua's treaty, the tribes beyond the Ebro, the Boii and Insubres).
2. **Shapes**: who draws an area. Islands and coasts are free; peoples' areas need a source (Pleiades regions, an old public-domain atlas, or the owner's books' maps read as interpretation, never traced into the picture).
3. **Disputes raised to the owner** only where a video needs the line (Carthage's Africa is the first).
4. **Labels**: realm names (ROMA, KARTHAGO) are names of regions, which the map does not show yet because nothing backs them; they would come with the claims.
5. **A first video that needs it**: the series' opening (218 BC) or the Alps episode's intro.

## Opinion (for discussion)

Worth doing, and the fact base is the way to make it true: colour follows claims, shape follows our coast plus a marked reading, and change follows events. Start small: one snapshot (218 BC) on the campaign stage with firm islands and Italy, approximate Spain and Africa shown as such. Animate changes after that.
