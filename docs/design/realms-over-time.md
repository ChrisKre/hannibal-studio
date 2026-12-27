# Design topic: realms coloured on the campaign map, over time

**Status: the look is decided, the years are story [#202](https://github.com/ChrisKre/hannibal-studio/issues/202).** The discussion was closed into it on 26 December 2026. The rest of this page is a proposal, but the owner asked to start with a snapshot of 218 BC (8 December 2026): built in [#205](https://github.com/ChrisKre/hannibal-studio/issues/205), open for kinds and edges. The closed discussion: [#199](https://github.com/ChrisKre/hannibal-studio/issues/199). Agents add findings here; they do not build on the ideas or decide them.

How realms are drawn is decided: colour that fades inwards from a border of small blocks ([campaign-map-blocks](campaign-map-blocks.md), 26 December 2026), and built ([block-drawing](../block-drawing.md#the-campaign-map)).

## What the owner asked

8 December 2026, with a still from a reference channel: Rome's lands in red and Carthage's in another colour, filled over the campaign map, with labels and standards on top. He asks what it takes to be historically correct, how to track it over time, whether it is a layer of its own, and what else is needed.

Earlier notes: political colour fills were among his reference-look wishes on 6 December (`docs/style.md`); the library's notes on maps ([facts and library](../features/facts-and-library/proposal.md#maps-and-pictures-as-sources-77)) already says a modern map is a reading, not a witness, and that two modern maps of 218 BC disagree on Carthage's Africa.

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

Colours: Rome red and Carthage dark green on every element (decided 8 Dec 2026; this line said Tyrian purple before).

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

A change can be animated with the ink spread from the effects mock-ups ([effects](effects.md)): the colour runs from the town that went over, faster along valleys.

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

## Sources for the layer

Findings, 8 December 2026. The owner wants the shapes kept by a routine, ideally year by year: stories [#201](https://github.com/ChrisKre/hannibal-studio/issues/201) (Research: the claims for 218 BC) and [#202](https://github.com/ChrisKre/hannibal-studio/issues/202) (the routine, blocked until this topic is decided and 218 BC is built by hand).

**For the claims (who belonged to whom, when).** The ancient texts, read as for any fact:

| Source | What it gives | In the library |
|---|---|---|
| Polybius 1-3 | The treaties, the provinces after the First War, Barcid Spain, the Ebro and Saguntum, the Gauls in 218 | Yes |
| Livy 21-30 | Year by year who went over and who was retaken; 22.61 lists the peoples who went over after Cannae | 21-22 yes, later books to be widened |
| Appian, *Iberica*, *Hannibalica*, *Libyca* | Spain and Africa, often the only connected account | Not yet |
| Diodorus 25-27 (fragments), Strabo (geography of peoples) | Scattered; who lived where | Not yet |
| The owner's books (Hoyos, Goldsworthy) | The modern reading, and the ancient passages behind it in their notes | Yes (book gates) |

**For the shapes (where a realm's edge runs).** No ancient source gives one, so each shape is a marked reading:

| Source | What it gives | Licence | Reachable from the cloud sandbox |
|---|---|---|---|
| Our own heights and coast | Islands, coasts, rivers and ridges as natural edges | As our inputs | Yes |
| Pleiades | Places and many peoples' regions with rough footprints (from the Barrington Atlas) | CC BY 3.0 | Yes (pinned dataset already used) |
| Ancient World Mapping Center geodata (GitHub) | Ancient coastlines, regions and other layers derived from the Barrington Atlas; which political layers exist for the 3rd century BC is still to be checked | ODbL | Yes (raw files) |
| Barrington Atlas of the Greek and Roman World | The standard scholarly atlas | Under copyright: a lead, read and cited, never traced into the picture | Book |
| Public-domain historical atlases (Shepherd 1911/1923, Kiepert, Spruner-Menke) | Whole-period maps such as "Rome and Carthage 218 BC" | Public domain, but older scholarship | Their usual hosts are blocked; the owner can upload scans |
| Maps in the owner's books (Hoyos, Goldsworthy, Lazenby) | The authors' readings, with their notes | Under copyright: leads | In the library |
| Wikimedia maps | Leads; often unsourced | CC BY-SA | Blocked; upload |

How they combine: the claim gives the colour, our coast and heights give the natural edges, Pleiades or AWMC gives a people's rough area, and where modern maps disagree (Carthage's Africa, Barcid Spain's inland edge) the edge is drawn soft and the difference is named in the script.

## Changes come from events, at the precision the sources give

Findings, 8 December 2026, on the owner's question whether the events that recolour the map are tracked, by day.

- **Keyed to events, not to dates.** The fact base already has the pieces: an event has a `when` with how sure it is, and an entity (a people, a town) can carry a fact `{ "fact", "at": EVENT, "from", "to" }` for the time it holds, allegiance included ([content](../features/facts-and-library/formats.md#entities-contententitiesidjson)); `saguntum-friend-of-rome` holds from 220 to 219 already. So "Capua goes over" is an event, Capua's side is a fact on the entity that starts at that event, and the realms layer recolours when the scene reaches that event. A scene's beat names the event, and the colour changes on that beat, whatever the calendar says.
- **By day only where a source gives the day.** The ancient writers mostly give the year (often the consular year), sometimes the season, rarely a day. Cannae has a Roman calendar date (Livy, Gellius, Macrobius), which is not a day in our calendar without a reckoning. Most changes of side (the towns of the south after Cannae, Livy 22.61) are given only as "after the battle" or "in that year". So each change carries the precision its passage gives (`year`, `season`, `after EVENT`, `day`), and the order of events matters more than the day.
- **The yearly snapshots of the routine (#202)** are then just the state at the end of each year; a scene uses the state at its event, which can fall between two snapshots.
- **Wars won and treaties** (the peace of 241 and the loss of Sicily, Sardinia in 238, the treaty of 201) are events like any other, with the treaty's terms as facts.

## The first snapshot (8 December 2026)

The realms as they are drawn today: [picture](../block-drawing/campaign.jpg).

Thirteen areas in `data/map/realms.json`, all but Ebusus resting on facts from [#201](https://github.com/ChrisKre/hannibal-studio/issues/201) (PR 207). Sharp where the edge is the coast and a fact backs the holder (Sicily, Sardinia, Melita); soft where the shape or the holder is a reading: Corsica (Hoyos alone), Carthage's Africa (how far inland is not said in the library; the Numidian kingdoms are left unfilled), Barcid Spain's inland edge, Italy's northern edge, Massalia, Hiero's part, the Po colonies. The colour is laid with the canvas `color` blend (the side's hue on the ground's own light) and a little multiply; a plain multiply turned both sides brown on the meadow. Woods stay above the fill, as in the reference.
