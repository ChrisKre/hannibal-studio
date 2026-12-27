# Design topic: history told like a point-and-click adventure

**Status: open, direction picked.** Scene and Script lanes, December 2026. The owner picked option 3 on 25 December, then turned down its cartoon drawing the same evening: the adventure moments stay, the look becomes serious, dark and fierce, anime with a 3D feel ([decisions](../decisions.md)). **Except for the test minute, the pictures on this page show how the moments work, not how they will look.** Questions 40 to 43 are open and nothing is built. Discussion: [#446](https://github.com/ChrisKre/hannibal-studio/issues/446). It touches the voice in the [series brief](../series-brief.md).

## The owner's idea

25 December: battles in the style of *The Secret of Monkey Island* instead of the usual dark, serious map video. A small commander walks over a drawn map; battles play in slightly crooked, colourful places; commanders get big expressive faces; a verb bar explains tactics ("use flank attack with tired enemy"); a council is a list of choices; an inventory shows supplies; the humour is dry; the music is retro. The facts stay completely correct.

## What was tried

A sample of 62 seconds with its own music and sound, in the project files under `adventure-style/` (`monkey-island-sample.mp4`), with the throw-away code. It tells four moments: the march to the Rhône, the crossing with Hanno's smoke signal, the elephants and the raft, and the council of Flaminius. The last two moments also exist as a drawn cartoon (`drawn-cartoon-sample.mp4`), from the same code.

![The four moments of the sample in pixels](adventure-style/pixel.jpg)

![Pixel, drawn cartoon, cartoon map with the adventure layer, council close-up](adventure-style/compare.jpg)

## Two ideas in one

The idea holds two things that can be chosen apart: a **look** (pixels or caricature) and a **way of telling** (verbs, choices, inventory, dry narrator). The way of telling works over any look, also over the cartoon map proposed on 25 December.

## Findings

### The way of telling fits our facts surprisingly well

- **The elephants are already a puzzle with a documented solution.** Polybius 3.46: they obey their riders up to the water and will not step in; earth is thrown on the rafts until they look like the path; the elephants walk on. "Use elephant with river" fails, "use earth with raft" works.
- **A council can be a list of choices without inventing a word**, if each line is an action the source names. Livy 22.3: everyone advises Flaminius to wait for his colleague and meanwhile send only cavalry and light troops; he storms out and gives the signal. All three lines of the sample come from that chapter.
- **The source can stand in the interface.** The sample shows "Polybius 3.46" in the picture while the moment plays. The channel's promise becomes part of the look.
- **It works without sound**, as the owner hoped, because the verb line says what is being done. This also collides with a rule: once there is a voice, words on screen do not repeat it ([storytelling](../storytelling.md#voice-and-words-on-screen)). Verb line and narrator must say different things.

### Where it breaks a rule we have

| Part of the idea | Conflict | Way out |
|---|---|---|
| Commanders who talk ("Ach, das wird schon gut gehen, Angriff!") | "Never put words into someone's mouth", and no invented quotation | The narrator jokes, the figures act and pull faces. A figure speaks only what a source reports |
| Insult duels before a battle | Same. The speeches in Polybius and Livy are the writers' own | Only where a source tells an insult or a retort, such as Hannibal's "in chains" at Cannae (Livy, `livy-dismounted-in-chains`) |
| Dry, cynical humour throughout | The voice of 9 December is dramatic, with humour "only where the sources are absurd by themselves" ([series brief](../series-brief.md#voice)) | A decision for the owner. Mass death at Cannae needs a switch in tone in any case |
| Battles from the side | "Top-down, camera angle high" (owner, 25 December) | Battles from above; the side view only for puzzles, councils and faces |
| "12 annoyed war elephants" in the inventory | A number is a claim | The slot shows the fact's number (37) |

### The look

- **Pixels solve the style clash by themselves.** Ground, men and words go through the same small grid and the same 64 colours, so nothing looks pasted on.
- **Pixels carry little detail.** The picture is 320 × 180 dots. Faces and small scenes are strong; a battle has room for blocks of about 20 men, a campaign map for about six names. A long quotation or a crowded map does not fit.
- **320 × 180 times 12 is exactly 3840 × 2160**, so 4K stays sharp.
- **It is cheap.** Four seconds (60 pictures) took 2.8 s here, on 4 cores without a graphics card, including the start of the browser. The same picture drawn in two runs had the same hash.
- **The drawn cartoon lies next to direction 1, "clean cartoon"**, of the map thread: flat colour, ink edge, one shadow. The two can share one drawing rule.

### How it would be made

The pasted concept names Aseprite, Photoshop, After Effects and GeoLayers. The sample used none of them: everything is drawn by code from the scene's second, on real heights and rivers, as the studio does already. That keeps the agent able to make and change scenes and keeps corrected facts in reach. What code does badly is charm: hand-drawn faces would be better. If the owner draws or buys portraits, they can come in as files, three or four expressions per commander.

It would be a second look beside the painted one, not a small change: new figures, a new campaign map, the verb and choice layers as scene elements, a new title and end. The Rhône pilot scenes would be rebuilt.

### Rights

Not legal advice; researched on 25 December 2026.

- **A style is free, its works are not.** Scenes, figures, music, logo and names of the game belong to Lucasfilm, that is Disney. Disney [stopped a fan-made Monkey Island game in 2013](https://www.cheatcc.com/articles/monkey-island-fan-game-announced-then-immediately-canceled/), soon after it was announced.
- **Do not rest the channel on parody or pastiche.** Germany's Federal Court applied the new European test on [3 September 2026 (I ZR 74/22)](https://www.gtlaw.com/en/insights/2026/9/german-federal-court-of-justice-applies-cjeus-pastiche-doctrine-and-confirms-lawful-music-sampling): a pastiche must evoke a work, differ from it noticeably and hold a recognisable artistic dialogue with it. It is a narrow exception, decided case by case.
- **An interface can be protected** if it is an original creation ([European Court, C-393/09](https://www.fieldfisher.com/en/insights/graphical-user-interfaces-can-be-protected-by-copyright-rules-european-court)). So the sample does not copy the game's verb grid, lettering or colours: it uses a Roman writing tablet with a stylus as the pointer, and its own tune.
- **Do not use the name** in titles, thumbnails, tags or the channel's description. Not checked: which marks are registered in the EU.

## Options

| | For | Against |
|---|---|---|
| **1 Pixel adventure**, everything | The most unmistakable; one look for all; cheap to draw | Closest to the game; little detail; strategy maps get crowded; replaces everything built for the painted look |
| **2 Drawn cartoon adventure**, everything | Expressive, sharp, room for text | Side views carry the story, so battles and strategy lose the map |
| **3 Cartoon map from above, with the adventure layer for chosen moments** (recommended) | Keeps formations, heroes, high camera and strategy; adds humour, puzzles and faces where the sources offer them | Two kinds of picture need one drawing rule; less radical |
| **4 Keep the serious look** | Nothing to rebuild | Looks like many other channels |

**Recommendation: 3.** A channel about battles and strategy needs its map. The adventure layer should appear at two to four moments an episode (since 27 December: [few, the map tells the story](../decisions.md)), a puzzle, a council or a pack list, not run through all twenty minutes, or the joke wears out. That number is a judgement, not a measurement. The narrator is dry, the figures never say invented words, and the source stands in the picture.

**Test before any rebuild** (made, see below; the viewers are missing): one minute of the Rhône half in option 3 with the studio's voice, beside the same minute in today's look, shown to a few people who do not know the project.

## The test minute

**Version 2, 26 December** (81 seconds, project files `adventure-style/rhone-test-minute-2.mp4`, throw-away code in `code/minute2/`): the Rhône crossing in the look the owner asked for. The map uses the blocks and the portrait square he picked that morning, on the dark 3D ground of the map thread. The two moments use its dark river scene and drawn face. The narrator is serious, with no jokes.

![The crossing, the choice, the elephants and the raft in the dark look](adventure-style/test-minute-2.jpg)

- **Two moments, 14 and 31 seconds**: the choice (attack, stay, send Hanno upstream; Polybius 3.42) and the elephants (3.46). The camera goes into Hannibal's portrait square and comes out in his close-up, with the same face. For the last 12 seconds the tablet disappears, so that the picture carries the drowning riders.
- **Voice and tablet say different things.** The narrator tells what happened, the tablet shows what is tried.
- **No block falls.** The sources used here give no losses for the crossing, so blocks push, break apart and run.
- **Assumed or invented:** the ground and the river (a stand-in, not the Rhône), all places, the number and order of the units, trees, tents, armour, faces, the evening light; blue for the Gauls is the counters' colour; the third choice stands beside the first two only in our telling: Polybius says Hannibal judged he could neither force the crossing nor stay, and then sent Hanno. That females have no tusks here is a drawing choice.
- **Shortened:** both rafts were pairs lashed together, and the elephants crossed in several trips. The film shows one of each.
- **Not checked:** the narration was not given to the fact-checker, and nobody has listened to the voice, music and sounds yet.

Version 1, 25 December, showed the same passage in the bright cartoon style with a dry narrator (`rhone-test-minute.mp4`). The owner turned that style down.

## Questions for the owner

Numbers continue the list in [#441](https://github.com/ChrisKre/hannibal-studio/issues/441).

39. **Which option?** Answered 25 December: option 3, but not in the cartoon look.
40. **How funny may it be?** Recommended: a dry narrator, serious when people die. This would change the voice decided on 9 December. The serious, dark look is about the pictures only, not the script (owner, 26 Dec), so the voice of 9 December stays until he says otherwise.
41. **May figures speak invented lines if they are marked as a joke?** Recommended: no.
42. **Is the source shown in the picture at such moments?** Recommended: yes.
43. **Portraits: drawn by code, or by a person?** Recommended: code for the test, then decide.

## Stories, once an option is picked

Not filed, because each option needs different ones. For option 3: the test minute; the elements `verb-tablet`, `choice-list` and `inventory` with their rule that every line names a fact; portraits with expressions; one drawing rule shared with the cartoon map; the humour rule in the series brief.

## Not done

No test with viewers, no 4K film, no test on the owner's PC. The music was measured for loudness, not judged by ear. No existing channel in this style was found in two searches, which does not prove there is none. In the sample these are invented: faces, clothes, colours, weather, evening light, tents, trees, numbers of men and boats, the exact spots, and the route, which is only roughly drawn; the river is today's. The sample's facts are compared or read in the passages, not signed by the owner.
