# Plan

The only page that says what is built, what comes next and what is undecided. [vision.md](../vision.md) says what the project is for, and [decisions.md](../decisions.md) what was settled and why.

## Done

- **1.** Terrain and coastline pipeline, shaded-relief tiles, map viewer.
- **2A.** Detailed terrain, three map styles with the Roman fresco as default, and a download command for real 30 m elevation.
- **2B.** Content as small files with a status for each, an edit mode with undo, pasting and a list of things to do, a timeline from 218 to 202 BC on which armies march, scene files with `describe`, `probe`, `check` and `snap` for an assistant, painted trees and buildings that change over time, and a staged Cannae with captions and a flat camera.
- **3.1.** Every march redrawn along ways an army could take, with a grade of evidence for each stop and route, four theories for the Alps and two for the march on Rome, a path finder, an automatic judgement of every march, and an import for places and roads.
- **3.2.** Layers that can be shown, hidden, locked, faded, reordered and timed. Notes: text, arrows, highlighted areas, pictures and cards, pinned to the map, the picture or a marching army. Cards filled from the content. Looks for troops as files with an editor. The campaign's armies and dates inside scenes.
- **3.3.** Films from the command line, in any size, as drafts or in full quality. Ready-made camera moves. Camera, captions, dates, notes and events edited on the time bar. A first video of the Alps crossing, 59 seconds long, which waits for the owner's verdict. It is not to be published before its claims are compared with the sources.
- **3.4.** Facts as content, tied to places, dates and sources, with a form, a search and checks. 17 of them stand behind the Alps video, and every claim in it leads to one. A library that takes in PDFs, scans, e-books and texts, finds passages, and fills the sources. The status `compared`. Cards say "mid Oct" and not a day that nobody recorded. **Still open:** the comparing itself, because no source text has reached the project yet.
- **3.5.** Scripts made of beats, whose lengths follow from their words. Scene times that count from beats, so that a longer sentence moves everything after it. Scripts in the editor and as a row on the time bar. Captions and subtitles from the script. The Alps video has a new script and a new scene, `over-the-alps`, 105 seconds long, which waits for the owner's verdict.

## Next

Each step ends with something you can use. The Playwright suite grows with every step.

| Step | What it adds | Done when |
|---|---|---|
| **3.6. Moods** | Unknown, danger, storm and relief, set for a part of the story. | The Alps video goes from danger through storm to relief, captions and army stay clear, and the same scene still gives the same film. |
| **3.7. Assistant skills** | Skills for research, script, scene and camera, a separate fact checker, a test viewer, hooks, and a description with sources and credits made from the facts used. | The fact checker finds errors planted in a copy of the Alps script. |
| **3.8. Second video** | Cannae, made with all of the above, with troops as tiles, a crowd as a second style, and the scenery redrawn: woods, trees, fields, houses and bare ground. The farm scene is brought up to it. | It needed clearly fewer corrections than the first, and the owner is content with how both battle scenes look. |
| **4. 3D test** | A small trial of a tilted camera over the Alps, in the fresco style. | We know how it looks and how long a frame takes, and decide whether to go on. |
| **5. Stages** | Fine ground for small areas and strips, and more kinds of plants and buildings for the period. | The camera dives from the campaign map into Cannae and stays sharp all the way down. |

Troops and scenery do not depend on steps 3.6 and 3.7. Another round of mock-ups, or the building itself, may come earlier.

## Designs for the next steps

These are agreed in outline. The details are settled while building, and the format is then described on its own page and removed from here.

### 3.6. Moods

| Mood | What it does | What it tells |
|---|---|---|
| [Unknown](mockups/mood-unknown.jpg) | The map goes dark and cold, except around one place | Nobody knows, or one side does not |
| [Danger](mockups/mood-danger.jpg) | The edges blur and close in, and colour drains | Look here, something is wrong |
| [Storm](mockups/mood-storm.jpg) | Cold light, cloud shadows, fog, snow | The land itself is the enemy |
| [Relief](mockups/mood-relief.jpg) | Warm light from one side | It is over, or hope |

- A mood is set for a part of the story, with a strength, and fades in and out. Named moods, not a row of sliders.
- It lies under names, notes, cards and captions. Armies and standards stay bright too; in the mock-up of the storm the army was too dark.
- Snow, clouds and fog follow from the second alone, like everything else in a scene.
- To be measured first: what blur costs without a graphics card. The editor may show a simpler version than the film.
- Motion blur on fast camera moves is wanted, and comes last, because it needs several pictures for each frame.

The formulas of the mock-up are in `analysis/mockups/moods.py`.

### 3.7. Assistant skills

- **Skills** hold the working steps and link to `docs/` instead of repeating them. They are written from what worked in the first video.
- **Fact checker.** An agent of its own that gets the script and the sources, and nothing else. It reports and changes nothing.
- **Test viewer.** Reads the script cold and says where it is bored or lost.
- **Hooks.** Run `./studio check` after each change to `content/`, and stop an assistant from setting `checked`.
- **No schedules for now.** They would only pile up findings for the owner to review.

### 3.8. Troops and scenery

**Tiles** are the usual look of troops in battles ([far](mockups/tiles-far.jpg), [near](mockups/tiles-near.jpg)).

- A tile stands for 1,000 men on foot or 500 on horseback. The number can be changed for a scene, and the picture says what it is.
- They should look flatter than in the mock-up: a thin edge and a short shadow, closer to painted wood than to plastic. This needs another round with the owner.
- Foot and horse differ by their sign, and Numidians also by their colour. How light troops, Gauls and Africans differ is open.
- Losses take tiles away. Scenes cannot change the number of men in a unit yet, so this needs a new kind of event.
- The tiles shown must agree with the men in the file, and with the card.

**Crowd** is a second style to try ([far](mockups/crowd-far.jpg), [near](mockups/crowd-near.jpg)): small painted soldiers seen from above, each standing for about a dozen men. From far away it turns into a flat shape, so larger figures may have to take over there. The horses need another round. To be measured: how fast thousands of moving figures are drawn.

Both are choices of `shape` in a look, beside the present ones, so a scene changes its style without being rebuilt.

**Scenery** is seen from straight above, without outlines: the colours of mock-up A with the finer ground and the light of B ([ground](mockups/ground.jpg)). The present trees and houses are drawn from the side, and so they look like stickers. Wanted: more detail, mixed trees, paths, stone walls, wells, dry stream beds, a river with bends and sandbanks. Trees and close views are the weak points of the mock-up. Scene files keep working, because they say what stands where and not how it is painted.

The formulas of the mock-up are in `analysis/mockups/cannae.py`.

## Voice, later

The videos will have a voice, the owner's or an actor's, but not yet. When it comes:

- **Reading copy.** A page for the speaker: numbered beats, pauses, the tone, and how to say the names.
- **Lengths.** `beatsOf` in `model/script.ts` is the one place where a recording replaces the estimate.
- **Recordings** lie in a folder, one file for each beat, or one file that is divided. They set the lengths. A new take replaces the old one, and everything after it moves.
- **Drafts carry the voice,** so that timing can be judged by ear. Final films stay silent, and sound is mixed in the video editor.
- Captions then no longer repeat what is said.

## Effects to add when a video needs them

In the order in which they would help the Alps video: a height profile along the route, rival routes that split off visibly, dust behind an army.

Also wanted, but for no video yet: films with a transparent background, and a rough cut of several scenes in script order.

## Parked

The simulation. It is looked at again when about three videos are out. [simulation.md](simulation.md) keeps its goals, steps and proposals.

## Waiting for the owner

Until these are settled, work goes ahead on the assumption in the second column.

| Question | Assumed for now | Needed by |
|---|---|---|
| How do source documents reach this machine? The library can take them in, but copying files to it is not possible for now | Not yet. Facts stay `from memory`, and the Alps video stays unpublished | Before publishing |
| Is the new Alps script right: its words, its order and its length of 105 seconds? The older version had 59 | Yes | Before the Alps video gets its moods (3.6) |
| Which version of the Alps video stays? | The new one. The older scene, `alps-crossing`, goes once the owner agrees | 3.6 |
| Who speaks, you or an actor? | Nobody yet | When a voice is added |
| Was the army at the top of the pass in mid October, as its file says? Polybius 3.54, from memory, points to late October or early November | Mid October | The comparing |
| How flat should the tiles be? | Flatter than the mock-up, shown again before they are built | 3.8 |
| Which is better for which moment, tiles or crowd? | Tiles, with the crowd for close views | 3.8, after trying both |
| Is Cannae the second video? | Yes, because its scene exists | 3.8 |
| Which Alpine route is the main one? | The Col Clapier, with the others shown faintly | Before publishing |
| Which elevation data may be used in published videos? | None is cleared yet. The [README](../README.md#before-anything-is-published) lists what to check | Before publishing |
| Where are final videos rendered, and is there a graphics card? | On the development machine, without one | 4 |
| Will the channel cover other wars and regions? | Not at first. Scene files name their map, and dates work for any year | Before a second map |

## Still open on the map

- Add ancient corrections to the coast and rivers as a cited layer: the Po delta, Ostia, Utica, the Rhône mouth and the Fucine Lake.
- Pass and peak heights are still in `data/authored`, because they shape the terrain. They need citations too.
