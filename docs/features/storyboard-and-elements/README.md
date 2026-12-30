# Storyboard and elements

**Before a scene is built you see it as a board: one card per part of the script, with a picture and a plain list of everything in it. The things on that list come from one catalogue.**

```mermaid
flowchart LR
  A[Script] --> B[Cast list: what is there, whose it is, what it does]
  C[Catalogue: every element the studio can draw] --> B
  B --> D[Storyboard: a card per beat with its picture]
  D --> E{Your yes: Storyboard}
  E --> F[Scene]
```

| | |
|---|---|
| **State** | Built and used for the Rhône half: ten versions of its storyboard, 44 cards. The catalogue holds 26 elements. **None of them is released, and the storyboard's pictures still show the old look** |
| **Still open** | [proposal.md](proposal.md): which elements the thirty episodes need, who gets a portrait, how things grow when the camera comes nearer |
| **Decided in** | [decisions](../../decisions.md#from-a-book-to-a-film) |

## What there is

1. **The cast list.** Per beat, everything on screen, one line per thing: what it is, whose it is, which body or person it stands for, what it does, where it stands, and the fact it rests on.
2. **The card.** The picture, the German text, what happens, camera, light, words on screen, and for each thing whether it is a fact, worked out, assumed or invented.
3. **The header.** What the whole episode needs: its stages, its light, its units, and what the ground still lacks. There is no style document per episode; the [style guide](../../style.md) is the one rulebook.
4. **The catalogue.** Every element with a name, what it stands for and what its number means, and test pictures from near and far. You see it on the [Episode pages](../episode-pages/README.md) under "Visual elements".

5. **The open ideas.** Under "Ideas" in the header: each idea for this episode, with the cards that show it or the reason why not.

## The first step: the open ideas

Before the first card is drawn, in every series:

1. `npm run storyboard -- ideas EPISODE` lists the open ideas for the episode, from `ideas` in the series plan (`content/series/plan.json`). Look through the open `lane:scene` issues for the episode as well. An idea that is missing in the plan is entered there first.
2. Each idea gets **a card, or a short reason why not**, in the storyboard's own `ideas` ([format](formats.md#briefs-contentbriefsidjson)). An idea can be used in another form than its prototype; `why` then says how.
3. `npm run check` refuses a storyboard that leaves one unanswered. The owner reads the answers on the Storyboard tab and in the message for a new version.

A version with the owner's yes is not reopened: a later idea waits for the next version. A film whose storyboard is a page (`.md`), such as the map explainers, answers its ideas in a section "Ideas" of that page; no check looks there.

**Who enters an idea:** whoever has it from the owner, with its episodes, its facts and its issue ([format](../series-story/formats.md#series-plan-contentseriesplanjson)).

## What you do

| When | You | Where |
|---|---|---|
| Per storyboard | Comment card by card, then send the round. The next version answers every comment | Episode pages, Storyboard |
| Per storyboard | Say yes | **Yes 2, the Storyboard** ([workflow](../../workflow.md#the-owners-four-yeses-per-episode)) |
| Once per element | Release its look. The release lapses when the picture changes | `npm run release -- ELEMENT`, in your own terminal |

**Comments that help most:** name the thing by the name in its list; say what you want to see, not how to build it; say must or suggestion; collect a round and send it together. A wrong number belongs to the cast list, a wrong look to the element, a wrong moment or place to the card.

## Rules

- **A scene designer picks from the catalogue only.** What is missing is asked for, never drawn into one scene on the side.
- **Every thing on screen names its facts, or is marked** as worked out, assumed or invented.
- **Every beat has something that visibly happens.** A camera move alone does not count.
- **The designer never writes a coordinate.** A place is said in words ("on the east bank, 300 m inland"), and code finds the spot and checks it: no ship on land, no unit in the river.
- **A film needs every element released.** A storyboard may use drafts.
- **An approved cast that changes is reported** and goes back to you.

## How a card's picture is drawn

**With the film's own code, in every series that has the block style.** Then the board shows what the film will show: the same ground, light, banners, signs and men.

1. The map: `npm run map -- fetch`, then `npm run map -- build STAGE`. A ground the studio lacks is defined and built as a stage of the series, not for the sketch alone.
2. Where every army stops on the wide maps, before any picture: `content/stops/SCRIPT.json` ([format](../scenes/formats.md#stops)). `npm run scene -- stops SCRIPT` draws the maps you see with the board; the check holds the pictures against them.
3. A sketch for each map or view, in the series' `content/sketches/`: an ordinary scene file with the camera, the groups and the signs ([format](formats.md#sketches-contentsketchesidjson)). It goes into the pull request with the brief, so that the board can be drawn again when the look changes. It names no look for its troops.
4. `npm run storyboard -- draw SCRIPT [BEAT…]` draws a picture for each beat into `renders/boards/`, where the episode pages take it. Add `--series NAME` for a series of its own.

**The series decides between men and blocks,** not the scene: `troops` in [its settings](../shared-studio/README.md#settings-of-a-series). To try the other look, add `--troops blocks` or `men` to the command, or use the picker in the scene editor, which leaves the film as it is. What goes into a film or an approved board has the look of its series.

**What the studio cannot draw yet,** such as a walled city close up, may still come from the [older kit](../../../scratch/blocks/README.md). The card says so under `effects`, and the header lists it under `needs`.

**A board that was drawn with the kit** stays valid for its story. Its pictures are drawn again with its next version.

## How it is made

| Step | Command | Code | Format |
|---|---|---|---|
| The storyboard's file | written by the scene designer | `src/scene/brief.ts` | [Briefs](formats.md#briefs-contentbriefsidjson), [cast lists](formats.md#cast-lists) |
| List the open ideas | `npm run storyboard -- ideas EPISODE` | `src/scene/brief.ts` | [Briefs](formats.md#briefs-contentbriefsidjson) |
| Draw the pictures | `npm run storyboard -- draw SCRIPT [BEAT…]` | `src/scene/sketches.ts` | [Sketches](formats.md#sketches-contentsketchesidjson) |
| Find and check the places | `npm run place -- BRIEF` | `src/scene/placement.ts` | [Cast lists](formats.md#cast-lists) |
| Print the catalogue | `npm run elements` | `src/scene/elements.ts` | [Elements](formats.md#elements) |
| Draw each element alone | `npm run elements -- canvas` | `src/scene/canvas.ts` | [Elements](formats.md#elements) |

## Other features

- **Needs:** the [script](../series-story/README.md), [facts](../facts-and-library/README.md), the [renderer](../renderer/README.md), the [map's stages](../map-and-terrain/README.md).
- **Used by:** the [Episode pages](../episode-pages/README.md) and the [scenes](../scenes/formats.md#scenes-contentscenesidjson).
