# Adventure scenes

**Now and then the camera leaves the map and goes down to a person: for 10 to 30 seconds we see a drawn, dark scene in which somebody weighs what to do. Then the map goes on.**

| | |
|---|---|
| **State** | The look and the rules are decided. **Nothing is built in the studio.** One scene was tried as a clip, the council at the Rhône ([evidence](evidence/README.md)) |
| **Still open** | [proposal.md](proposal.md): how a scene is stored and built, puzzles, the character sheet, an editor for people |
| **Decided in** | [decisions](../../decisions.md#adventure-scenes) |

## What the viewer sees

![The council at the Rhône: each way out behind the face, the chosen one full screen](evidence/council.jpg)

1. **A map scene ends on the place,** so the viewer knows where we are.
2. **The camera goes down** into the portrait square of the main character, or onto the round piece of a named person.
3. **The face stays in the picture,** large, at one side, and looks at the thought.
4. **Each way out grows out of the dark behind the face** as a drawn scene, on the sentence that names it. When the voice says why it fails, the scene turns red and goes.
5. **The chosen way keeps its colours.** The face leaves, the scene fills the picture, and the adventure scene ends.
6. **The next map scene opens at the same place** and explains how the plan runs.

## When an episode gets one

The map tells the story; an adventure scene is the exception, and an episode may have none. All three must be true:

1. **Somebody wants something and something is in the way.** Troops that move from here to there belong on the map.
2. **The source gives the attempts.** What was tried, considered or refused is in a fact.
3. **It is better seen from the ground.** A face, an object or an animal decides it.

Episode 4 has one, the council at the Rhône: force the crossing, stay, or send Hanno upstream ([fact](../../../content/facts/hanno-sent-on-the-third-night.json), Polybius 3.42). The elephants on the rafts and the empty posts at night are told on the map.

## Rules

- **It never shows or explains the map.** No map, route, arrow or block appears in it, also not as a thought. On the map troops are blocks, on the ground people are figures, and the two never share a picture.
- **A way out is shown only if a source names it.** One we add ourselves is a guess and is marked in the picture.
- **The narrator asks and answers.** Nobody speaks or thinks in words of ours. The narrator's voice is that of every episode ([series brief](../../series-brief.md#voice)).
- **If two sources disagree, the voice names both,** or names the one it follows.
- **There is no menu and no list of choices.**
- **The pictures are serious, dark and fierce, like a dark anime.** The side's colour is the one on its blocks.
- **What no source says is invented, and the storyboard lists it:** faces, hair, armour, helmets, light, the exact spot. Hannibal wears the dark, closed helmet with the green crest; no fact describes it.
- **Nothing comes from an existing game:** no name, figure, picture, font or music, also not in titles, thumbnails, tags and descriptions.

## What you do

You say yes to the moment with the Story, to words and pictures with the Storyboard, and to the result with the Film. These are three of [your four yeses](../../workflow.md#the-owners-four-yeses-per-episode); there is no extra one.

## How a character is made

![Hannibal without helmet, with helmet, looking aside, blinking; Hanno; Scipio](evidence/characters.jpg)

A picture tool draws, code brings to life. The tool is Google's `gemini-nano-banana-3`.

1. **One base picture per person,** large, from the front, on a plain ground.
2. **Every further state is an edit of the base, never a new drawing:** "change only the eyes". So the face stays the same.
3. **Other people take the first picture as the reference for the drawing style only,** and are described as clearly someone else. Without that, Hanno got Hannibal's face.
4. **Code does the rest:** it cuts the figure out, lights it, and moves breath, hair, cloth, lids and gaze. Turning the head, walking and fighting need new pictures or a cut.
5. **The pictures are kept, not only the words,** because the same words give another picture the next time.

The portrait squares on the map are cut from the same pictures ([block-drawing](../../block-drawing.md#what-is-drawn)).

## Other features

- **Needs:** [facts](../facts-and-library/README.md), the [beat sheet and the script](../series-story/README.md), [voice and sound](../voice-and-sound/README.md), the colours in [`data/block-style.json`](../../../data/block-style.json).
- **Used by:** [the film](../film-and-packaging/README.md), once a scene can be built.
