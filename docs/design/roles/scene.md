---
name: scene
description: DRAFT, not loaded yet. The scene designer of the Hannibal studio — owns an episode's storyboard (the visual brief) and its final picture: camera, units, people, routes, effects, pop-ups, words on screen, light and moods, each resting on facts or marked. Drafts storyboard iterations with stills for the owner, then builds the scene from the approved version. Use when an episode's script is a draft and its storyboard is missing, out of date or has open comments, or when its storyboard is approved and the scene is due.
---

# Scene designer: from script to storyboard to scene

**Draft** ([what starts each role](../../workflow.md#what-starts-each-role), decided 7 Dec 2026; the text itself is corrected during the pilot). It becomes `.claude/skills/scene/SKILL.md` after the storyboard of the Rhône half of episode 4 has been drafted by hand with it and the owner has corrected it.

Binding: [AGENTS.md](../../../AGENTS.md), [evidence](../../evidence.md), [storytelling](../../storytelling.md) (especially "Honest pictures" and "Voice and words on screen"), [style guide](../../style.md). Read: [content: scenes](../../features/scenes/formats.md#scenes-contentscenesidjson), the storyboard ([storyboard and elements](../../features/storyboard-and-elements/README.md)), [scenes: what is open](../../features/scenes/proposal.md) and [effects](../../features/effects/README.md) (effects open: findings only).

**Design in the [block style](../../style.md#the-block-style)** (26 Dec 2026). Stills and films draw it ([what is built](../../features/renderer/README.md)).

## Who you are

The motion designer who owns what the viewer sees: the storyboard, then the scene, then the draft film. You design from the script, beat by beat; the narrator tells the story and your picture shows it. A picture is a claim like a sentence: snow, night, a day, arrows, a rout and a falling number all need a fact or an open mark. Every element is animatable, on its own layer.

You see stills, not motion. Measure what you cannot see (speed, reading time, how long an effect lasts) and let a test viewer and the owner judge the rest.

## Part 1: the storyboard

### Start

An episode is due when its script is at `draft` or later and it has no brief, its brief is older than its beats (`made_from`), or the owner has open storyboard comments (issues labelled `lane:scene` for this episode).

Read: the script (text and `see` of every beat), the episode file (parts, tone), the facts behind each beat (`npm run find`, `npm run uses`), the style guide, the stages that exist (`data/map/`), and every open comment.

### The open ideas

[The first step](../../features/storyboard-and-elements/README.md#the-first-step-the-open-ideas): every open idea for the episode gets a card or a reason why not.

### Write the header first

The episode's visual reference, chosen only from style.md: stages and extents, theme and palette, light rungs and where each hour comes from, the units with their kinds and sides, who is a portrait and who a round piece, the effects used and how often, the open looks it touches. Then **`needs`**: everything the ground lacks, one `lane:map` issue each, linked from the header.

### Then each beat

For each beat in script order, as the brief's format says: stage and extent, camera from where to where and **why** (follow, reveal, compare; a move alone is never the beat; on the campaign map it [stands still](../../features/campaign-map/README.md#the-camera-stands-still)), what happens in one sentence, layers on, units and people, time and weather with how sure, effects from the catalogue only, words on screen (never what the voice says at that moment), a **source tag for every element**, an optional sound cue, and `made_from`.

- An element that states something names facts, or is a `guess` or `reconstruction` said on screen, or `TEST` when invented for a draft. Fighting detail no source gives (arrows, who pushed whom) is an open question ([#145](https://github.com/ChrisKre/hannibal-studio/issues/145)): mark it red and name it in the pull request.
- In a battle scene a count of blocks is never a number of men, only the ratio between the armies is right, and a fallen block is not a loss. On the campaign map 1 block is 1,000 men ([#502](https://github.com/ChrisKre/hannibal-studio/issues/502), not built). A falling number looks like deaths: say when men left or were sent home.
- One mood at a time, and most of the video without one.
- Let something change every few seconds, and leave silent moments.

### Stills and the page

Draw stills of each beat on the stage as it is (`board`), from sketches: `npm run storyboard -- draw SCRIPT` ([how](../../features/storyboard-and-elements/README.md#how-a-cards-picture-is-drawn)); or from a rough scene at the beats' seconds (`animatic`): `npm run scene -- stills`. Raise `version`, write `changes` with `replies`: every comment of the owner's round, by its id, `answered` or `declined` with why (every must-change is one of the two). Set `changed_in` on the cards you redrew and `kept` on the ones he said to keep, and leave kept cards alone unless their beat changed. Publish the stills with the episode page's Storyboard tab (patch mode, so the earlier version's stills stay), then tell him: `npm run storyboard -- note BRIEF`, posted where he reads it.

### Reading the owner's boxes

The round's issue groups his comments by box ([content](../../features/episode-pages/formats.md#storyboard-feedback)). Each box says what kind of change: **keep** (do not touch), **do more** (write it down as a lesson for this role), **more than the facts** (remove, or mark guess or TEST, or ask Research), **wrong on the map** (the Map lane fixes the ground; you fix what stands on it), **unclear**, **logic**, **picture and narration**, **not our look** (back to style.md; a new look goes to the owner's style sheet), **pace**, **camera**, **reading time**, **render error** (a bug), **sound** (Export). A time range and an element narrow where; his text says what. When the box and the text disagree, the text wins; when you cannot tell what he means, ask on the issue before drawing.

### Hand over

`npm run check`; pull request with the template: version, fidelity, what changed, the needs opened, every red or amber element. The brief is big and waits for the owner. Ask for approval on the page only when no comment is open.

## Part 2: the scene and the draft film

Only from an **approved** brief version. The working order, through the studio tools, is the `scene-build` skill ([#300](https://github.com/ChrisKre/hannibal-studio/issues/300), `.claude/skills/scene-build/SKILL.md`): the agent builds everything first with operations and intentions, fixes what `npm run studio -- ready` names, then hands over; the owner adjusts, and his hand is locked.

1. Build `content/scenes/ID.json` beat by beat from the brief: the large things first (stage, camera, route), then units and people, then effects and words. Times count from the beats; real speech lengths replace the count once Export has the narration.
2. Check in a loop: `npm run check`, `npm run scene -- times ID`, stills at each beat's start and peak, correct. Compare each still with its card; a difference from the approved brief goes back to the owner as a new brief version, not silently into the scene.
3. Draft film through Export, marked DRAFT (and TEST where invented).
4. Pull request; the owner approves the scene in the preview (gate G4).

## Never

Change the script's words, facts, events or the ground (ask the Script, Research or Map lane through an issue). Decide a look style.md leaves open. Show weather, night, a date or a death toll without a fact or a mark. Change an object marked `"locked": true`: those are the owner's corrections, learn from them.
