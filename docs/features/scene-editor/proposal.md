# Scene editor: what comes next

The order of building is decided (28 December 2026), and its first two steps are built: [README](README.md). How each part works in detail is a proposal until it is built and you have used it. Epic: [#246](https://github.com/ChrisKre/hannibal-studio/issues/246), discussion: [#403](https://github.com/ChrisKre/hannibal-studio/issues/403).

**Try the rest:** the [clickable wireframe](https://claude.ai/artifact/JEJbdB28G9xnMCvEFtdNbX) (private page). It shows real pictures of the Rhône scene; it saves nothing and is not the studio.

## The order of building

Decided on 28 December. The film in production says when a step is needed.

| Step | You can then … | Issues |
|---|---|---|
| **1. Find your way, and tell the agent** | Built. **Not done** until you have corrected one real scene with it and said what stopped you | [#391](https://github.com/ChrisKre/hannibal-studio/issues/391) |
| **2. Move units and draw their paths** | Built. **Not done** until you have corrected one real fight with it. Left out: form line, regroup, hide | [#456](https://github.com/ChrisKre/hannibal-studio/issues/456), [#457](https://github.com/ChrisKre/hannibal-studio/issues/457) |
| **3. Encounters** | end a path on the enemy, get a fight, and pick among its versions | [#539](https://github.com/ChrisKre/hannibal-studio/issues/539) |

Without a place in the order: armies on the campaign map ([below](#armies-on-the-campaign-map)); change words, delete, unlock ([#392](https://github.com/ChrisKre/hannibal-studio/issues/392)); light and mood ([#393](https://github.com/ChrisKre/hannibal-studio/issues/393)); add signs and troops ([#395](https://github.com/ChrisKre/hannibal-studio/issues/395), [#396](https://github.com/ChrisKre/hannibal-studio/issues/396)); the camera's path ([#397](https://github.com/ChrisKre/hannibal-studio/issues/397)); the whole film ([#401](https://github.com/ChrisKre/hannibal-studio/issues/401)); sound on the timeline ([#402](https://github.com/ChrisKre/hannibal-studio/issues/402)). *Recommended:* #392 next, because it is small and missing everywhere.

**A step is done** when you have corrected one real scene with it, without help, and said what stopped you. A test in Chrome walks the same way.

## What step 2 leaves open

- **Waiting less when the two sides miss each other.** Then their meeting is reckoned up to eight times, about 20 seconds for the big fight on the Rhône ([evidence](evidence/README.md)).
- **Form line, regroup and hide** as deeds of a unit: the scene file has no words for them yet. They come when an episode needs them.
- **"Automatisch" for bends,** where the studio picks: not built. Without a choice they wheel as one line.
- **A tight bend is not named.** A line needs a radius of half its width plus 2.5 block lengths; a tighter one looks crowded, and the editor does not say so.
- **How tight the bends are** (eng, mittel, weit), as the wireframe asks: left out, because the drawn way says it already and the two could contradict each other.
- **Turning about on the spot,** as a choice of its own.
- **Moving a commander by his portrait** together with his unit.

## Encounters

A path that ends on an enemy becomes an encounter ("Begegnung"). The march runs into the fight without a halt. The panel shows who takes part, from which side, how it ends and which fact backs that; "Andere Fassung" plays the same event in another way, and three versions can be watched side by side. The same version always gives the same film.

How troops clash, and what the agent writes for it, is worked out in [encounters](../encounters/proposal.md) and waits for its own answers.

## Armies on the campaign map

How a commander and his army look there is being tried out and is not in the studio yet. Once it is, the editor treats an army like a unit of a fight:

- **One army is one thing.** You click the commander or his men and get both.
- **Its way has numbered places** you pull, add and take out, with the time at each station. Where the way follows a road the sources back, the editor says so before you leave it.
- **Where it stood and where it is drawn are two things.** An army set aside because there is no room keeps its true place, and the editor shows both.
- **How many men it has** is a fact with its source. The editor shows it and does not let you pull it.

## A shot nearer than 4 km

Fights nearer than 4 km are refused; short shots of real men may be an exception, if you allow them. When you set the camera nearer by hand while the troops are men, the editor should ask once and write down your yes with the date. It should also offer a cut at the next camera key, because a slow way out is still too near for its first seconds. An agent can never give this yes. It comes after the exception itself is in the studio ([#539](https://github.com/ChrisKre/hannibal-studio/issues/539)).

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
