# Design topic: scene elements, the cast list before the storyboard

**Status: built, with open questions.** The catalogue ([#182](https://github.com/ChrisKre/hannibal-studio/issues/182)), the canvases ([#183](https://github.com/ChrisKre/hannibal-studio/issues/183)), the owner's release ([#184](https://github.com/ChrisKre/hannibal-studio/issues/184)), cast lists ([#185](https://github.com/ChrisKre/hannibal-studio/issues/185)) and placement in words ([#187](https://github.com/ChrisKre/hannibal-studio/issues/187)) work as [content](../content.md#elements) describes. The page stays as the reasoning. What is still open is tracked by the discussion issue [#178](https://github.com/ChrisKre/hannibal-studio/issues/178). Agents add findings here; they do not build on the ideas or decide them. The owner decides; the pull request that writes the outcome into [decisions](../decisions.md) closes the issue.

**Since 26 December 2026** the film's look is the [block style](../style.md#the-block-style), decided and not built. It changes what the catalogue holds, not how it works: block units replace the counters, round pieces and portraits replace the hero counter and probably the standards. The planned pieces are in `src/scene/block-elements.ts`.

Related: [production-roles](production-roles.md) (decided), storyboard feedback [#158](https://github.com/ChrisKre/hannibal-studio/issues/158), effects [#70](https://github.com/ChrisKre/hannibal-studio/issues/70), standards and portraits [#143](https://github.com/ChrisKre/hannibal-studio/issues/143), walled towns [#144](https://github.com/ChrisKre/hannibal-studio/issues/144), what a picture may show [#145](https://github.com/ChrisKre/hannibal-studio/issues/145), light by the hour [#146](https://github.com/ChrisKre/hannibal-studio/issues/146), hand-made close-ups [#167](https://github.com/ChrisKre/hannibal-studio/issues/167), textures [#175](https://github.com/ChrisKre/hannibal-studio/issues/175), storyboard v2 [PR 168](https://github.com/ChrisKre/hannibal-studio/pull/168).

## The owner's idea (8 December 2026)

Before a storyboard is drawn, each scene says plainly **what is placed**: "5 infantry counters for Carthage, 2 for Rome, 3 boats for Carthage, arrows for the troop movements, effects". Each kind of element has a clear definition in code, so the scene designer can pick it up. The storyboard of the Rhône pilot is progress but not good enough; the owner thinks this step is what is missing.

Questions the owner asked: how are visual elements defined now; who defines the elements of a scene; how does the owner give feedback on them; how does a description become code; does the scene designer need skills; what else is open.

## How visual elements are defined now

There is no single list. Elements are spread over four places, and each speaks a different language:

| Where | What it defines | Weakness |
|---|---|---|
| [style guide](../style.md) | The look in words: counters, standards by rank, the light ladder, moods | Words only; no names the code uses |
| `src/web/signs.ts` | How to draw: `counter` with a sign (`foot`, `horse`, `bow`), `heroCounter`, `standard` (rank 1 and 2), `sheet`, `label`, `scroll`, `caption`, `nameSheet`, `signSheet` | Drawing functions, not a vocabulary; nothing says when to use which |
| `src/scene/model.ts` (on the branch of PR 168) | The scene file: `groups` with a `kind`, `count`, `basis`, `facts`, keys over time; `texts` (four kinds); `arrows`; `flashes`; `falls`; `smoke`; `snow`; `time` | `GroupKind` mixes **who** with **what**: `romans`, `gauls`, `hanno` (sides and people) sit beside `boats`, `ships`, `elephants`, `fire` (objects). The drawing is chosen by a lookup in `frame.ts` (`KIND_SIGNS`, `PROPS`). A new element means a new kind in two files |
| `content/briefs/rhone-uebergang.json` (PR 168) | The storyboard card per beat | `units` and `effects` are **free text** ("Boats and canoes: props, 18 drawn, not a count"). Nothing checks them, and nothing ties them to what the scene draws |

So the gap the owner sees is real: the card says in prose what the scene should hold, the scene file says it in its own words, and nobody can check that the two agree. Storyboard v1 drew boats as troop counters and v2 drew boats the script never crossed; both mistakes sat between the prose and the code.

## Proposal: three layers, one vocabulary

```
script beat "see" (prose, screenwriter)
   -> cast list per beat (typed, scene designer; the owner approves)   <- new step
      -> scene file (places, times, keys; scene designer)
         -> stills / animatic / film
```

### 1. The element catalogue (in code)

One file, `src/scene/elements.ts`, lists every **element kind** the studio can draw. Each entry is the definition the owner asks for:

| Field | Example: `boat` | Why |
|---|---|---|
| `id` | `boat` | The one name used in the cast list, the scene file and feedback |
| `family` | `counter`, `prop`, `standard`, `sign`, `line`, `effect`, `word`, `light` | Tells what rules apply |
| `what` | A river boat or canoe, drawn as a painted miniature | One sentence a person reads |
| `stands_for` | An object the sources name; never a number of men | The evidence rule for this kind |
| `count_means` | `nothing` (a few drawn for many) / `one body` (counters) / `exact` (6 elephants if the source counts them and we draw them all) | Stops a count from being read as a number |
| `sides` | any, coloured by side | Who may own it |
| `params` | `size` 0.6–1.6, `facing`, `load` (empty, men, horses) | The only knobs a designer may turn, with ranges |
| `verbs` | `appear`, `move`, `cross`, `land`, `shuttle`, `sink` | What it can do over time; each verb is one animation in code |
| `layer` and `scale` | props layer; sized by zoom, hidden above 60 km | Where it sits and when it is too small to show |
| `draw` | the function in `src/web/` | The code |
| `status` | `approved` / `proposal` / `parked` | Only `approved` elements go into a film; the owner approves the look once, on the catalogue sheet |

**Who and what are split.** A cast entry says what is drawn (`counter.foot`, `boat`), whose it is (`side: carthage`) and which body or person it stands for (an entity id such as `hanno-detachment`). Then "Romans" is a side, "Hanno" is an entity, and "boat" is an element; today's `GroupKind` would be replaced by these three.

A first catalogue, from what exists and what the pilot asked for (status as it stands):

| Family | Elements | Status today |
|---|---|---|
| counter | `counter.foot`, `counter.horse`, `counter.bow`, `counter.column`, `counter.hero` | Drawn (painted look, PR 154); hero not placeable in a scene |
| standard | `standard.rank1`, `standard.rank2` (`rank3` open, #143) | Drawn, not placeable (#70) |
| prop | `boat`, `ship`, `raft`, `elephant`, `horse` | Proposals in PR 168; 2.5D look parked until the owner's reference images |
| sign | `camp`, `town` (walled, #144), `place-mark`, `crossing-mark` | Camp in PR 168; town open |
| line | `arrow.move`, `arrow.attack`, `route`, `front` | Arrow exists in the format; attack and front not; what fighting arrows may claim is #145 |
| effect | `night`, `smoke`, `fire`, `flash`, `snow`, `fall`, `rout`, `rockfall`, `strike` | Some drawn; list and rules in #70 |
| word | `label`, `route-label`, `caption`, `day-scroll`, `source-card` | Drawn except source card |
| light | `day`, `evening`, `golden`, `night` | Drawn; by the hour is #146 |

Two outputs follow from the file at no cost: **`npm run elements`** prints the catalogue as a table (this is what the scene skill reads, so the skill never goes stale), and **a catalogue sheet** on the Episode pages shows each element drawn once, at two zooms, on both sides, with its status. The owner judges the look of a boat there, once, not in every storyboard.

### 2. The cast list per beat (the new step)

The storyboard card's free text `units` and `effects` become a typed list. A sketch for beat `ueberfahrt` of the Rhône pilot:

```json
"cast": [
  { "id": "army",        "element": "counter.foot", "side": "carthage", "count": 1, "for": "hannibal-army",
    "do": "waits on the west bank", "facts": ["army-at-crossing"] },
  { "id": "big-boats",   "element": "boat", "side": "carthage", "count": 3, "params": { "size": 1.5, "load": "horses" },
    "do": "cross upstream", "facts": ["larger-boats-upstream"], "tag": "fact" },
  { "id": "canoes",      "element": "boat", "side": "carthage", "count": 12, "params": { "size": 0.8, "load": "men" },
    "do": "cross in the lee of the big boats", "tag": "fact", "count_note": "drawn, not counted" },
  { "id": "swimmers",    "element": "horse", "side": "carthage", "count": 4,
    "do": "swim behind the sterns", "facts": ["horses-swim"] },
  { "id": "gauls",       "element": "counter.foot", "side": "gauls", "count": 3, "for": "volcae",
    "do": "move down to the water", "tag": "fact" },
  { "id": "move-gauls",  "element": "arrow.move", "side": "gauls", "from": "gauls", "to": "east bank",
    "tag": "invented", "why": "the direction is ours; the sources say they came to the bank" }
]
```

(Fact ids above are placeholders for the sketch; a real list names real facts.)

`npm run check` would then test what prose cannot:

- every `element` is in the catalogue, and `approved` before a film (a `proposal` is allowed in a board and marked on it);
- the **counter rule** (proposal, from 7 Dec): one counter per body the sources name, a line of at most three for one body, at most about eight counters on screen at once;
- every entry has `facts` or a `tag` with a reason (the evidence rules for pictures, [storytelling](../storytelling.md) "Honest pictures");
- `count` of a counter is never read as men; a falling count needs a fact or a mark;
- each beat has at least one entry that **does** something visible (AGENTS.md: a camera move alone does not count);
- the scene file holds the cast and nothing else: every group, arrow and effect in the scene names a cast entry, and every cast entry appears in the scene in its beat.

The last test is the bridge from text to code: the scene designer can no longer draw something the list does not hold, or forget something it does.

### 3. From cast list to scene file

The cast list says **what** and **what it does**; the scene file adds **where** and **when** (places, routes, seconds, camera). A small command could write the scene's skeleton from the cast (`npm run scene -- from-cast ID`: one group per entry with its element, side, count and facts; empty keys to fill). The designer then only places and times. This keeps the translation mostly mechanical and leaves the creative part (composition, timing, camera) where it belongs.

## Who owns what (proposal)

| Step | Owner | Owner of the decision |
|---|---|---|
| `see` on each script beat: what the viewer should see, in prose ("the boats cross, the Gauls run") | Screenwriter | Owner, with the script |
| The **cast list** of each beat | Scene designer | **Owner approves it** before stills are drawn |
| A new element kind (not in the catalogue) | Scene designer asks for it as a `needs` entry; map or scene lane builds it | Owner approves its look on the catalogue sheet |
| Places, times, camera in the scene file | Scene designer | Owner, in the storyboard |

Why the scene designer and not the owner or the screenwriter: the screenwriter thinks in sentences and facts, the designer in pictures and knows the catalogue; the owner's time is the scarcest (8 h a week, [decisions](../decisions.md)), and approving a short list is cheaper than writing it. The owner can always write or correct a line directly; a corrected line is marked `"locked": true` and agents learn from it.

The cast list is reviewed **before** stills: a text review of a few lines per beat takes minutes, catches "3 boats, not 18" and "no Roman counter here" early, and leaves the stills to judge composition, look and timing only.

## The owner's feedback, by level

Feedback lands better when it says which level it is about. Each level has its own place:

| Level | What you judge | Where you comment | Example |
|---|---|---|---|
| **Catalogue** (once per element) | How a kind of thing looks | The catalogue sheet, comment on the element | "`boat`: too flat, wants an ink outline and a shadow" |
| **Cast** (per beat, before stills) | What is there, how many, who, what it does | The cast list on the storyboard card | "`ueberfahrt`: 3 big boats is right; drop the arrow, the boats moving say it" |
| **Picture** (per beat, stills/animatic) | Where, when, how big, camera, timing, mood | The beat card, with #158's boxes and a time range | "0:12–0:15 too fast; Gauls should be visible when the boats land" |

How to guide the scene designer (a draft for the owner):

1. **Name the element by its id** in the cast list ("`canoes`", "`gauls`"), or the element kind for the look ("`boat`"). Then the comment goes to exactly one line of code.
2. **Say what you want to see, not how to code it.** "The Gauls should look surprised from behind" is better than "move group gauls 200 m east": the designer finds the means, and the outcome is what you judge next round.
3. **Say must or suggestion** (#158). A must blocks approval; a suggestion the designer may decline with a reason on the issue.
4. **Judge the level in front of you.** On a still, don't fix counts that the cast list already had; if the count is wrong, it is a cast comment, and the list changes first.
5. **Approve in pieces.** Approve the catalogue entries once, the cast list per beat, then the pictures. An approved piece only changes through a new version with a reason.
6. **Show, if words fail.** A reference picture, a rough sketch on a still, or "like beat X" points better than an adjective. Reference images go to the project folder and are linked in the comment.
7. **One round, one message.** Comments collected and sent together ("Send to designer", #158) give the designer a whole picture of what to change.

## Does the scene designer need skills?

Yes, but one skill, not many ([production-roles](production-roles.md): one assistant with skills). The draft [roles/scene.md](roles/scene.md) would gain:

- a **cast step** between the header and the beat cards: read each beat's `see`, write the cast from the catalogue only, check it, show it to the owner;
- a **reference** generated from code (`npm run elements`), not copied into the skill, so it always matches what exists;
- **worked examples**: the Rhône pilot's cast lists once the owner has approved them, plus the owner's locked corrections, as the examples the designer learns from;
- the rule: **an element not in the catalogue is a `needs` entry**, never a new drawing slipped into a scene.

A separate "element designer" skill (to draw new kinds) is not needed yet: new kinds are rare and go through the map or scene lane as stories.

## Other questions (open)

1. **How many counters.** The proposed rule is one per named body, at most about eight on screen. Does a large army in a battle (Cannae: several named wings) need a different rule, for example one counter per wing or per line?
2. **What a count means.** Props drawn "a few for many" (18 boats for hundreds) versus exact (6 elephants for 37 is neither). Should every prop count be said on screen, or once per video?
3. **Arrows.** Movement arrows are easy to back; attack arrows claim who pushed whom, which the sources rarely give (#145). Which arrows are allowed without a fact?
4. **Close-ups.** The 2.5D props (boats, elephants) are parked until the owner's reference images (#167). Does the catalogue hold one entry per element with a map look and a close-up look, or two entries?
5. **Persons.** Is Hannibal a hero counter, a standard with a portrait (#143), or both? Is that a catalogue entry or a parameter?
6. **Effects.** #70 lists strike, fall, rockfall, rout, date scroll, source card; the pilot added night, smoke, flash, fire. Which are approved for the catalogue now?
7. **Textures** (#175): when the owner's textures arrive, are they parameters of elements (a `town` with a wall texture) or their own elements?
8. **Order with the script.** Should the screenwriter's `see` already name catalogue elements, or stay free prose? Proposal: free prose, so the script stays readable; the designer translates.

## Second round: canvases, releases, feedback into code, placement (8 December 2026)

The owner's follow-up: fold the catalogue into the storyboard now; an overview of every visual item and how it is built; a canvas per item with the owner's feedback, iterated until it looks good, with a release process; how feedback reaches the code; and how words become places on the map, reliably, by an agent.

### The element book: one canvas per element

A page beside the Storyboard tab on the Episode pages, built from the catalogue file:

- **Overview**: one row per element: id, family, status, version, which episodes and beats use it, the file and function that draw it, open comments.
- **Canvas** per element: the element drawn on a neutral patch of the painted map, at three zooms (campaign, stage, close), on each side it may have, at the ends of its parameter ranges, and each verb as a short loop (a boat crossing, a counter routing). Same renderer as the film, so what is approved is what the film shows.
- **Feedback** on the canvas: the same boxes, rounds and replies as the storyboard cards (`src/scene/feedback.ts`, PR 181: a comment's optional `element`, `t: [from, to]`, must or suggestion, "Send to the designer"), so the owner learns one way of commenting; on a canvas `element` is the element id, on a card the cast entry id.
- **History**: each version's stills side by side, with what changed and which comment it answers.

### Release: proposal, draft, approved

| Status | Means | Who moves it |
|---|---|---|
| `proposal` | Named in a cast list or a `needs`, maybe drawn as a stand-in | Scene designer |
| `draft` vN | Drawn; canvas published; open for comments | Scene or Map lane |
| `approved` vN | The owner approved this version on its canvas | **Owner only** |
| `parked` | Waits on something (the 2.5D look waits on reference images) | Owner |

Approval works like `compared` for facts: it stores a **hash of the canvas stills**. Any change to the drawing code that changes a pixel changes the hash, and the approval lapses until the owner looks again. Nothing else can silently change an approved look. A storyboard may use `draft` elements, marked on the card; a **film needs every element `approved`**.

### From feedback to code

1. The owner comments on a canvas (or on a cast entry or a beat card) and sends the round (#158's "Send to designer").
2. The round becomes one issue, labelled with the lane and the element ids (#161's routing, extended to elements).
3. The scene designer (or the map designer for ground) changes the element's draw function or its parameters, never a scene to work around it, renders the canvas, and opens a pull request with before and after stills and each comment answered.
4. The canvas shows the new version; the owner approves or comments again. A comment not followed gets a reason on its issue.

An element's look is code and stays code (`src/web/`); the catalogue entry points at it. The owner never edits code; a correction the owner makes on a cast list or a placement is marked `"locked": true`.

### From words to places on the map

The hard part is placement, and an agent is poor at inventing coordinates. So the agent never writes raw coordinates. It writes **where in words the code knows**, and the code turns them into metres:

- **Anchors** that exist already or are planned: gazetteer places (`data/sites/`, Pleiades), reckoned marks with their `why` (the Rhône crossing), routes (a fraction along), rivers (a distance up from the sea: `map -- upriver`), and the stage's named places.
- **Relations** on anchors: `west bank of the rhone at crossing`, `on the water between the banks at crossing`, `2 km upstream of crossing`, `along route 0.3 to 0.6`, `facing east`, `in a line of three, 400 m apart`. A small, fixed vocabulary, each resolved by a function that knows the ground (which side of the river, land or water).
- **Checks** after resolving: boats on water, counters on land, nothing in the sea that should not be, everything inside the camera's view in its beat, no two marks on top of each other, distances that a fact gives are kept.
- **A shift in metres** only as the last step, with a reason, and visible in the placement overlay.
- **A placement overlay** on every storyboard still: each element's id, its anchor and relation as a small tag, so the owner can say "`gauls` too far from the bank" and the designer changes the relation, not a number.

The scene format already has the start of this (`Pos`: a stage point, a route fraction, or a named place with a shift). The proposal widens it with river banks, water and relations, and makes it the only way to place a cast entry.

### The video workflow, changed

```
script (screenwriter, owner) ----------------------------------.
   |                                                            |
cast lists per beat (scene designer; OWNER APPROVES, text)      |
   |                                                            |
   +--> new or changed elements --> element canvases            |
   |        (scene/map lane; OWNER APPROVES each, by hash)      |
   |                                                            |
placement in words -> board stills with overlay (owner comments)|
   |                                                            |
animatic (timing, camera) -> owner comments -> new version      |
   |                                                            |
film (only approved elements, approved brief) <-----------------'
```

Elements run as their own track beside the episodes: once a boat is approved, every later episode uses it without a new review. The first episodes pay for the catalogue; later ones mostly reuse it.

### Opinion

The owner's instinct is right: the storyboard reviews have mixed three questions (what is there, how it looks, where and when), and each round fixed one and broke another. Splitting them into the cast list, the element canvas and the placed board makes each review short and each comment land in one place. The risk is building too much tooling before the next storyboard. The thinnest path: the catalogue with the ten elements the Rhône pilot needs, the cast lists as text, the canvas page without a feedback form at first (comments on the Artifact page by hand, as the pilot did), then placement words for rivers. Storyboard v3 is the test.

## Not decided, not built

Nothing above is built. Stories created 8 December 2026, none `ready`, none starts before the owner decides #178: catalogue [#182](https://github.com/ChrisKre/hannibal-studio/issues/182), element book and canvases [#183](https://github.com/ChrisKre/hannibal-studio/issues/183), release [#184](https://github.com/ChrisKre/hannibal-studio/issues/184), cast list [#185](https://github.com/ChrisKre/hannibal-studio/issues/185), scene from cast [#186](https://github.com/ChrisKre/hannibal-studio/issues/186), placement in words [#187](https://github.com/ChrisKre/hannibal-studio/issues/187), feedback to code [#188](https://github.com/ChrisKre/hannibal-studio/issues/188), scene skill [#189](https://github.com/ChrisKre/hannibal-studio/issues/189), Rhône storyboard v3 [#190](https://github.com/ChrisKre/hannibal-studio/issues/190).
