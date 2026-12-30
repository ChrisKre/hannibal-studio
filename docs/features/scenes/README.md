# Scenes

**A scene says what the viewer sees, second by second, for one script on one map. The agent builds the whole scene from the approved storyboard; you correct it.**

![A frame from the crossing of the Rhône](../renderer/evidence/crossing.jpg)

| | |
|---|---|
| **State** | Built. There are three scenes, all for the Rhône half of episode 4 and all drafts: one for the campaign map, one for the crossing and one close view of it. The crossing has two fights worked out block by block |
| **Still open** | [proposal.md](proposal.md): how the agent's taste is judged, and which movements of troops are missing |
| **Decided in** | [decisions](../../decisions.md#from-a-book-to-a-film) |

## What a scene holds

1. **The clock.** Every time hangs on a part of the script ("1.5 seconds after the attack begins"). When the real voice is longer or shorter, the pictures move with it.
2. **The camera.** Where it looks and how wide the picture is.
3. **Who is there.** Each body of troops, boat or camp comes from the [catalogue](../storyboard-and-elements/README.md) and has a side.
4. **What they do**, in words: march, cross, attack, retreat, hold, camp. The software makes the movement.
5. **Battles.** The scene says what happens; each block walks, strikes and falls by itself, at one tempo for all films.
6. **Light, words on screen, highlights and extra sounds.**

A script that plays on two maps has a scene for each, and the film cuts between them.

## What you do

| When | You | Where |
|---|---|---|
| When a scene is ready | Watch it, correct it, add single things. What you change is locked for the agent | The [editor](../scene-editor/README.md) |
| Per film | Say yes to the film | [Workflow](../../workflow.md#the-owners-four-yeses-per-episode) |

## Rules

- **A picture follows from the scene file and its second alone.** Only a fight is worked out from its first second. The same file gives the same film.
- **Everything that claims something names its facts** or says that it is assumed: troops, night, snow, dates, fights, losses. Moods and highlights claim nothing.
- **A number of blocks is never a number of men,** except on the campaign map, where one block is 1,000.
- **Ships stay on water, troops on land.** The check follows each of them.
- **Nobody races across the map.** A long march fades out and in.
- **Fights are seen from at least 4 km.**
- **The agent changes scenes only through the studio's tools,** never by writing the file by hand, so each step can be undone.

## How it is made

| Step | Command | Code | Format |
|---|---|---|---|
| Build a scene from its storyboard | the `scene-build` skill | `src/studio/` | [Operations](../scene-editor/formats.md#operations-and-the-journal-srcstudio) |
| Read the scene at a second | `npm run scene -- times SCENE` | `src/scene/model.ts`, `intents.ts` | [Scenes](formats.md#scenes-contentscenesidjson) |
| Work out a battle | by itself, when the scene loads | `src/scene/battle.ts`, `data/battle-tempo.json` | [Battles](formats.md#battles-block-by-block) |
| Check ground and pace | `npm run scene -- ground SCENE`, `pace SCENE` | `src/scene/ground-check.ts`, `pace-check.ts` | [Scenes](formats.md#scenes-contentscenesidjson) |
| Check every single man | `npm run scene -- men SCENE` | `src/scene/men-check.ts` | [Scenes](formats.md#scenes-contentscenesidjson) |
| Draw single pictures | `npm run scene -- stills SCENE 12 40` | `src/web/` | |

How units meet, look and count: [encounters](../encounters/README.md).

## Other features

- **Needs:** the approved [storyboard](../storyboard-and-elements/README.md), the [script](../series-story/README.md), the [map's stages](../map-and-terrain/README.md), the [renderer](../renderer/README.md), [voice and sound](../voice-and-sound/README.md).
- **Used by:** the [film](../film-and-packaging/README.md), the [editor](../scene-editor/README.md).
