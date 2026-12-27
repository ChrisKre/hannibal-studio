# Design topic: telling the story on the campaign map

**Status: open.** Tracked by the discussion issue [#243](https://github.com/ChrisKre/hannibal-studio/issues/243). The owner agreed to the approach (8 December 2026: no fixed structure, a shared toolkit, map moments marked in the script). The tools and the four questions at the end are **not decided**: each recommendation is marked as such and stands only until the owner decides in [#244](https://github.com/ChrisKre/hannibal-studio/issues/244). Agents add findings here; they do not build on the open parts or decide them.

**Since 26 December 2026** troops and people follow the [block style](../style.md#the-block-style) (built for the Rhône scenes), so three tools below change shape: the **hero banner** becomes the portrait square, the **strength squares** are overtaken (owner, 27 December: on the campaign map a unit's own blocks count 1,000 men each, [#502](https://github.com/ChrisKre/hannibal-studio/issues/502)), and the **clash** is two units that meet and push, not two banners whose poles cross. Not redesigned yet.

It folds in [#222](https://github.com/ChrisKre/hannibal-studio/issues/222) (the style sheet for storytelling tools and arrows) and builds on the campaign map ([campaign-map-blocks](campaign-map-blocks.md)) and realm growth and spotlight (#213, #214). Colours follow the owner's rule of 8 December: one empire, one colour across every element.

## The rule

**No fixed structure.** Every episode tells part of its story on the campaign map, but each episode decides for itself when the map appears, how long it stays, how it zooms and which tools it uses. What episodes share is only the **toolkit** below and **one way for a script to mark a map moment**.

Every tool stands for something a fact says. A tool with no fact behind it is not drawn. The tool's look comes from the style guide; what it says comes from the facts.

## Reference pictures (owner, 8 Dec)

Stills from another history channel's videos, kept in the project files under `campaign-map-toolkit/refs/` and not in git (they are not ours):

| # | Shows | Taken for |
|---|---|---|
| 1 | Crossed swords on the map with a name and date plate ("Battle of Ramillies, May 23rd 1706") | Battle marker |
| 2 | Round portrait medallions with speech bubbles over a realm | Speech bubble |
| 3 | Hero banners on poles: name plate, portrait, side colours, a column of small unit squares beside it | Hero banner with strength |
| 4 | Broad translucent arrows in several colours, sweeping along the routes, crossing realms and sea | Route arrows |
| 5 | Two hero banners whose poles meet at one point, strength squares on the outside of each | Clash |

## The toolkit

Each tool: what it **tells**, what **fact** it needs, how it **moves**. "Built" means it exists in the catalogue (`npm run elements`); the rest are proposals.

### Ground and camera

| Tool | Tells | Needs | Moves | State |
|---|---|---|---|---|
| **Realms of a year** | Who rules what, at that moment | The realm file of the campaign, by year | appear, change year | Built (PR 216) |
| **Realm grows / shrinks** | A realm gains or loses ground | A fact for the change | the gold edge draws the new border, the band grows in | Built (PR 218) |
| **Spotlight** | "Look at these powers" | none beyond the realms shown | the rest greys and darkens, the named plates lift | Built (PR 218) |
| **Zoom to a place** | "Now it happens here" | a place on the stage | the camera dives to the place; at the end it cuts or dissolves to the close stage (for example `campaign` to `rhone`) | Proposal |
| **Zoom out** | "And meanwhile, elsewhere" or "what it means for the war" | none | the reverse of the dive | Proposal |

### Movement

| Tool | Tells | Needs | Moves | State |
|---|---|---|---|---|
| **Route arrow, land** (ref 4) | An army marches from A to B | facts for the start, the end and stations on the way | a broad, half-transparent ribbon in the side's colour grows along the route with its head | Proposal, replaces `arrow.move` (#222) |
| **Route arrow, sea** | A fleet sails from A to B | as above | as above, over the sea, lighter, with a ship at its head | Proposal |
| **Edge of the arrow by certainty** | How sure we are of the way | | the same language as the realm edges: solid where a fact fixes the way, dashed for a reading or reconstruction, dotted where sources disagree | Proposal |
| **Fleet** | Ships at sea | a fact naming the fleet | ships move along the sea arrow | Built (`ship`) |

### People and forces

| Tool | Tells | Needs | Moves | State |
|---|---|---|---|---|
| **Hero banner** (refs 3, 5) | A commander and the army he leads | the person, the place | rises on its pole, travels at the head of the route arrow | Proposal; grows from `counter.hero` and the standards (rank 1–2). Portrait slot stays empty until portraits are decided (#143): the side's emblem stands in |
| **Strength squares** (refs 3, 5) | How big the army is, and how it shrinks | a fact with numbers | a column of squares beside the banner, crossed for foot and slashed for horse, as the counters are. When a fact gives a smaller number, squares fade out one by one | Proposal |
| **Clash** (ref 5) | Two armies meet | a fact that they fought | the two banners travel to the place and their poles cross; the loser's squares fade; then crossed swords remain. On a close stage the fight itself is the decided contact fight (`fights`, [content](../content.md#scenes-contentscenesidjson)) | Proposal |

### Signs on the map

| Tool | Tells | Needs | Moves | State |
|---|---|---|---|---|
| **Crossed swords** (ref 1) | A battle or fight took place here | a fact for the fight and its place | drop in with a small shake; a plate with name and year. Large for a battle, small for a skirmish. A battle's swords are where the camera **dives in** to the battle's own stage | Proposal |
| **Speech bubble** (ref 2) | Someone said something | a source that reports the speech | the bubble springs from a medallion or banner; read time from the words | Proposal, see question 1 below |
| **Thought cloud** | Someone believed or planned something | a source that reports the belief | as the bubble, in a cloud form | Proposal |
| **Letter or envoys** | A message, an embassy, a treaty | a fact naming the message or envoys | a sealed letter (or envoy figure with a branch) travels along a thin line from sender to receiver | Proposal |
| **Gold coins** | Money: pay, tribute, buying, bribes | a fact that money changed hands | coins stack up or travel from payer to receiver | Proposal |
| **Year scroll** | When we are | the year | the scroll top left changes year, and the realms with it | Built (`day-scroll`, with years) |

### What stays out

Funny invented lines in bubbles (ref 2 is a modern joke format), arrows for movements no fact gives, swords at places no source names. If a script needs one of these, the writer goes back to the sources first (AGENTS.md: source, fact, script, scene).

## How a script marks a map moment

A beat in a script can carry one `map` entry. The screenwriter writes it in words; the map designer checks and builds it. Proposed shape:

```json
"map": {
  "stage": "campaign",
  "year": 218,
  "camera": "from Iberia to the Rhône, then dive to the river",
  "tools": [
    { "tool": "route", "who": "hannibal", "from": "new-carthage", "to": "rhone-crossing-place", "via": ["ebro", "pyrenees"], "facts": ["polybius-march-distances"] },
    { "tool": "strength", "who": "hannibal", "foot": 50000, "horse": 9000, "facts": ["army-over-the-pyrenees"] }
  ]
}
```

- `tool` is a word from the toolkit list above, nothing else.
- Every tool names its facts. The tool may show only what those facts say.
- `camera` is in words, as storyboards already are; the scene designer turns it into shots.

The map designer checks each map moment: the tool exists (or is asked for as a new element), the places are on the stage, and the facts say what the tool shows. Later `npm run check` can do the first two by itself; the third stays with the fact-checker, who gets the map moment's words as one more sentence.

## First example: episode 4, the Rhône half

The pilot script `rhone-uebergang` has twelve beats and none on the campaign map. Storyboard v3 already planned two campaign-map shots without script backing (realms, then cut to the river; Scipio's fleet along the coast). Proposed map moments, each with its facts:

| # | Where in the episode | Map moment | Facts |
|---|---|---|---|
| 1 | Opening of *der-fluss* (needs one new sentence before it) | Campaign map 218, realms. Hannibal's banner at New Carthage with his strength from the Ebro (90,000 foot, 12,000 horse). The land arrow grows to the Ebro, over the Pyrenees, to the Rhône; at the Pyrenees squares fade to 50,000 and 9,000. The camera dives at the Rhône, and the film cuts to the river stage | `army-at-the-ebro`, `army-over-the-pyrenees`, `polybius-march-distances` |
| 2 | *rom* | Zoom out to the campaign map. Scipio's banner at Pisa; a sea arrow with sixty ships along the coast to Massalia, in five days. A thought cloud over Scipio: Hannibal is still far away. Both banners are in one picture, so the viewer sees he is wrong | `scipio-lands-at-massalia`, `scipio-thinks-hannibal-far`, `scipio-consul` |
| 3 | *boote*, as a test of the rule | Gold coins for buying the boats would be the obvious sign, but the fact says Hannibal "got" the boats. Coins are drawn only if Research shows that Polybius says he bought them (the fact is narrowed or a new one written, never widened) | `dugout-canoes` (not enough today) |
| 4 | After the crossing (next part of the half, not yet scripted) | A letter line from the Po valley to the Rhône: envoys with Magilus arrive. A speech bubble at the assembly, indirect speech as Polybius reports it: they will guide the army by a short, safe way to a rich land | `magalus-and-the-boii`, `celts-speak-to-the-army` |
| 5 | Scipio marches up (not yet scripted) | Small crossed swords near the Rhône: 500 Numidian horse meet 300 Roman horse. A small clash of two banners, and a note that Goldsworthy doubts the losses | `first-skirmish-at-the-rhone`, `goldsworthy-skirmish-claims` |
| 6 | End of the Rhône half | Zoom out. Hannibal's strength now 38,000 foot and 8,000 horse; his arrow turns up the Rhône, away from the sea. Scipio arrives three days late, then two sea arrows part: Gnaeus with most of the army to Spain, Publius with few men back to Genua. The plan of Rome changes on the map | `army-at-the-rhone`, `march-away-from-the-sea`, `scipio-three-days-late`, `gnaeus-sent-to-iberia`, `livy-scipio-to-genua`, `goldsworthy-scipio-learned-at-massilia` |

Moments 1 and 2 replace the two unbacked campaign shots in storyboard v3. Moments 4 to 6 wait for the script of the rest of the Rhône half.

## Open questions for the owner

Each answer below is a **recommendation, not decided** (owner, 8 Dec: "put your recommendation in for now, but mark it"). Work may use it until [#244](https://github.com/ChrisKre/hannibal-studio/issues/244) decides; then this section is rewritten and the decisions go to [decisions](../decisions.md).

1. **What may a speech bubble say?** *Recommendation, not decided:* only what a source reports someone said, in German. Quotation marks only where the source gives direct speech; otherwise plain words without quotation marks; the source's name small under the bubble. A reported belief takes a thought cloud. No invented lines.
2. **What is one strength square?** **Answered on 27 December:** a unit's own blocks do this work, 1,000 men each. The older recommendation was 5,000 foot (crossed square) and 1,000 horse (slashed square). Hannibal at the Ebro is then 18 + 12 squares, at the Rhône 8 + 8 (rounded, the plate gives the exact number).
3. **Banner without portrait for now?** Portraits are parked (#143). *Recommendation, not decided:* the side's emblem in the portrait slot until the owner decides.
4. **A style sheet for the new tools?** *Recommendation, not decided:* widen #222 to several designs each of route arrows, swords, bubble, letter, coins, banner with strength squares and clash, drawn on the campaign stage, for the owner to pick.
