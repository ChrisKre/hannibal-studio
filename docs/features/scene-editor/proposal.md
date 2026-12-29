# Scene editor: what comes next

The order of building is decided (28 December 2026), and its three steps are built: [README](README.md). How each part works in detail is a proposal until it is built and you have used it. Epic: [#246](https://github.com/ChrisKre/hannibal-studio/issues/246), discussion: [#403](https://github.com/ChrisKre/hannibal-studio/issues/403).

**Try the rest:** the [clickable wireframe](https://claude.ai/artifact/JEJbdB28G9xnMCvEFtdNbX) (private page). It shows real pictures of the Rhône scene; it saves nothing and is not the studio.

## The order of building

Decided on 28 December. The film in production says when a step is needed.

| Step | You can then … | Issues |
|---|---|---|
| **1. Find your way, and tell the agent** | Built. **Not done** until you have corrected one real scene with it and said what stopped you | [#391](https://github.com/ChrisKre/hannibal-studio/issues/391) |
| **2. Move units and draw their paths** | Built. **Not done** until you have corrected one real fight with it. Left out: form line, regroup, hide | [#456](https://github.com/ChrisKre/hannibal-studio/issues/456), [#457](https://github.com/ChrisKre/hannibal-studio/issues/457) |
| **3. Encounters** | Built. **Not done** until you have made one real fight with it. Left: [what step 3 leaves open](#what-step-3-leaves-open) | [#539](https://github.com/ChrisKre/hannibal-studio/issues/539) |

Without a place in the order: what is left for [armies on the campaign map](#armies-on-the-campaign-map); light and mood ([#393](https://github.com/ChrisKre/hannibal-studio/issues/393)); add troops ([#396](https://github.com/ChrisKre/hannibal-studio/issues/396)); the camera's path ([#397](https://github.com/ChrisKre/hannibal-studio/issues/397)); the whole film ([#401](https://github.com/ChrisKre/hannibal-studio/issues/401)); sound on the timeline ([#402](https://github.com/ChrisKre/hannibal-studio/issues/402)). *Recommended:* next the points of a letter's or a planned way, pulled by hand; then troops, the camera's path, sound, the whole film.

**A step is done** when you have corrected one real scene with it, without help, and said what stopped you. A test in Chrome walks the same way.

## What step 2 leaves open

- **Waiting less when the two sides miss each other.** Then their meeting is reckoned up to eight times, about 20 seconds for the big fight on the Rhône ([evidence](evidence/README.md)).
- **Form line, regroup and hide** as deeds of a unit: the scene file has no words for them yet. They come when an episode needs them.
- **"Automatisch" for bends,** where the studio picks: not built. Without a choice they wheel as one line.
- **A tight bend is not named.** A line needs a radius of half its width plus 2.5 block lengths; a tighter one looks crowded, and the editor does not say so.
- **How tight the bends are** (eng, mittel, weit), as the wireframe asks: left out, because the drawn way says it already and the two could contradict each other.
- **Turning about on the spot,** as a choice of its own.
- **Moving a commander by his portrait** together with his unit, in a fight. On the campaign map it works.

## What step 3 leaves open

- **A fight between troops that are in no battle yet.** Units must stand in the same battle of the scene file. Comes with adding troops ([#396](https://github.com/ChrisKre/hannibal-studio/issues/396)).
- **Attacking a wall, a rampart or a wood:** waits for the [encounters](../encounters/proposal.md) themselves.
- **Versions of one part.** A version holds for the whole battle, not for one pair in it.

## What changing and deleting leaves open

- **Deleting a single unit of a fight.** Its marches, meetings and ends name it; what the others then do has to be asked.
- **Notes on a text hang on its number in the list.** After an earlier text is deleted, such a note points to the next one. Texts would need names of their own.
- **On which side of its army a sign stands** (`beside`): not on the page yet.

## What adding leaves open

- **An arrow in a close scene** ([#395](https://github.com/ChrisKre/hannibal-studio/issues/395)): once drawn it stays until the scene ends, because the scene file has no end for it. On the campaign map a planned way is the arrow.
- **A race** between two armies cannot be added by hand: a click names only one army. The agent adds it.
- **The points of a letter's or a planned way** cannot be pulled after it is added; delete it and add it again, or write a note.
- **A fact the script does not name** is not offered. It comes into the script first.

## What the first real scene leaves open

Found by an agent on 29 December ([the list](evidence/README.md#one-real-scene-corrected-by-an-agent)):

- **A city on the campaign map cannot be clicked.** All cities are one thing in the list.
- **Many boats of one side fill the timeline** with rows of the same name, and push the other side below the edge.

## Armies on the campaign map

Armies are pulled and sent on marches ([README](README.md#what-you-can-do-today)). Left:

- **The time at each station** of a way. Today a way has one beginning and one end.
- **Roads.** Where the way follows a road the sources back, the editor says so before you leave it. It needs roads in the map's data.
- **Where it stood and where it is drawn are two things.** An army set aside because there is no room keeps its true place, and the editor shows both. The scene file has no words for it yet.
- **Several armies at once,** and adding a new army.

## Questions still open

1. **May the question "what backs this?" wait until you hand in?** Today it interrupts you before the change. *Recommended:* yes; such questions would stand under "Offen", and handing in waits for the answers.
2. **Do notes go to the agent at once, or together when you press send?** *Built:* together, as on the Episode pages, so that it answers the whole picture and not half a thought. Say if you want it otherwise.

## Later, when a film needs it

- **Refuse one fight, not all fights of a scene.** Today a changed scene is compared field by field, and all its fights are one field.
- **The evidence lens in the editor:** the picture coloured by how sure each thing is. It exists in the preview page.
- **A request box:** "Numidians two seconds later" becomes steps you see before they apply.
- **A curve editor** for how a movement speeds up and slows down.
- **An editor for adventure scenes** ([proposal](../adventure-scenes/proposal.md)).

**Not planned:** a globe, an After Effects plugin, a second project format, editing facts or scripts in the editor.
