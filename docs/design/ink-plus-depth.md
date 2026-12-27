# Ink plus depth: the plan for the switch

**The look is decided** (owner, 26 December 2026, [decisions](../decisions.md)); what it is stands in the [style guide](../style.md#ink-plus-depth), and nowhere else. The owner approved the steps on 26 December (pull request 492). **Step 2 is done**: he said yes to the reference pictures the same evening; they stand in the style guide. **Step 1 is done** (pull request 491), **step 4 is built** (27 December; portrait in pull request 495), and the test of step 3 has run twice on the owner's PC with the old finish, with the same bytes; the new look needs the same test, and films stay off the card until then. Working choice of the coordinator (27 December, not the owner's decision): if two runs in the new look match, films use the card. The rule in [decisions](../decisions.md) changes only with the owner's yes. This page goes away when the last step is done.

These pictures are the first tests that the choice was made on, with flaws since repaired (dots on the land, thin smoke, even rock). What counts is the style guide.

![A siege today and as a test](ink-plus-depth/siege.jpg)
![Mountains: the depth look of 25 December, today, the test](ink-plus-depth/alps.jpg)
![A burning city today and as a test](ink-plus-depth/fire.jpg)
![A wood today, with ink plus depth, and without ink](ink-plus-depth/dial.jpg)

## The steps

| Step | What you see afterwards | Thread | Needs first | The owner |
|---|---|---|---|---|
| **1 The old look is gone** ([#458](https://github.com/ChrisKre/hannibal-studio/issues/458)) | Editor, films and pages know only blocks | Choose a faster editor architecture (running) | – | Approves the pull request |
| **2 Reference pictures and numbers** ([#409](https://github.com/ChrisKre/hannibal-studio/issues/409)) | One set of pictures in the final look: both maps, wood, mountains, troops, siege, fire, in day, evening, golden hour and night. The kit draws them, the numbers are in `data/block-style.json` | Explore a map with more depth | 1, and the yes to this plan | **Says yes to the pictures** |
| **3 Film speed** | We know how long 20 minutes in 4K take, with and without the graphics card | Choose a faster editor architecture | The owner's PC: the short test film twice, with a restart between. Before step 4, and once more after it | **Runs the test; decides whether the card may draw films** |
| **4 The studio draws it** ([#409](https://github.com/ChrisKre/hannibal-studio/issues/409), [#411](https://github.com/ChrisKre/hannibal-studio/issues/411)) | All four Rhône scenes open in the new look, battle map and campaign map, and so do stills and films: ground, light, ink, hollows, trees. Hannibal's portrait stands in scenes | Choose a faster editor architecture | 1, 2 and the test of 3 | Tries the editor, approves |
| **5a Fire and smoke** ([#223](https://github.com/ChrisKre/hannibal-studio/issues/223)) | Flames that glow and smoke that rises, in place of the flat dot | Explore a map with more depth | 4 | Approves |
| **5b The rest of the campaign map** ([#463](https://github.com/ChrisKre/hannibal-studio/issues/463)) | Roads, towns, villages, the trail behind the army, the dashed plan, fog | Improve counters and map elements | 4 | Approves |
| **5c Troops and people** ([#303](https://github.com/ChrisKre/hannibal-studio/issues/303), [#417](https://github.com/ChrisKre/hannibal-studio/issues/417), [#421](https://github.com/ChrisKre/hannibal-studio/issues/421)) | Scenes can use Numidians, light troops, a guard and single people | Update everything to block style | 4 | Approves |
| **5d Camp** ([#418](https://github.com/ChrisKre/hannibal-studio/issues/418)) | A real camp close up, in place of the stand-in | Explore a map with more depth | Design picked 26 Dec, drawn by the kit (`scratch/blocks/camp.js`); the building after 4 | Releases it from its canvas |
| **6 Pages** ([#414](https://github.com/ChrisKre/hannibal-studio/issues/414)) | Visual elements and Episode pages show the new look; thumbnails and title cards are drawn again | Update everything to block style | 4 for the ground and troops; each part of 5 as it lands | Releases the elements; a release given before the switch lapses, because the picture changed |
| **7 Storyboard 11 of the Rhône half** ([#375](https://github.com/ChrisKre/hannibal-studio/issues/375)) | Every shot of the refined script in the new look, with the adventure moments | A thread of its own (Scene) | 5, 6 and the picked moments | **Yes to the storyboard** |
| **8 The Rhône half as a film** ([#336](https://github.com/ChrisKre/hannibal-studio/issues/336)) | The first finished film, with voice, sound and music | A thread of its own (Scene, Export) | 3, 7 | **Yes to the film** |

**Side by side:** The test of 3 can run today, beside 1, and beside 2. The four parts of 5 run beside each other. The words of the Rhône half and the first adventure steps wait for none of this. Steps 5a to 5c touch the same renderer: each keeps to a file of its own, and the renderer's thread takes them in one after the other.

## What does not change

Blocks, marks, sizes, the sides' colours, the camera, the borders of the realms, the dark mood, and every rule about what a picture may claim. The scene files stay as they are.

## Walls and siege pieces

Step 2 draws them in the new look, stones on the walls included, so that the look holds for a siege too. The studio learns them with the Saguntum episode, not now: the Rhône half has no walls, and no feature is built without a film that needs it. The facts for walls and engines come first ([#472](https://github.com/ChrisKre/hannibal-studio/issues/472)).

## The adventure scenes

They keep their own look: drawn people with fine lines ([adventure-scenes](../features/adventure-scenes/README.md)). They run on a line of their own, in the thread "Explore a Monkey Island style".

| Step | What you see afterwards | Needs first | The owner |
|---|---|---|---|
| **A People** | Hannibal and Scipio, father and son, each with a full set of pictures | – | **Yes to both Scipio faces** |
| **B Moments** | The few places in episode 4 that become adventure scenes; the main story stays on the map (owner, 27 Dec). Picked on 27 December: only the council at the Rhône | – | Picked |
| **C Words and pictures** | Script and drawn pictures of each moment | B; missing facts first (Polybius 3.46, how far the elephants obey) | With the storyboard |
| **D Adventure scenes in the studio** | They open in the editor and come out in the film, with light and small movements | Step 1 | Approves |
| **E The handover to the map** | The picture goes from the face over to the block map at the same place, in the same light, and back | D and step 4 | With the storyboard |

At the handover only light and time of day must match on both sides. Both take them from `data/block-style.json`.

## Cost, and what is not known

- **Speed.** Measured in the cloud without a graphics card, 1920 × 1080, average of three pictures: the siege 1.6 s today and 4.5 s in the test, the mountains 1.8 s and 3.7 s. With the hollows reckoned at half size the kit now takes 2.7 s and 3.4 s, about 1.8 times the first finish. At that rate a film without the card takes about 65 hours for 20 minutes in 4K, against today's [reckoned 36 hours](../features/film-and-packaging/evidence/README.md#what-a-4k-minute-costs). **Measured in the studio** (27 December): 12.3 s a 4K picture against 7.2 s, 1.7 times, so about 60 hours. **Films in this look practically need the card.** Its test was to come before the building; the building went ahead on a branch after the first of the two runs; the second gave the same file.
- **The owner's PC** has not drawn the new look. The trial of the block style ran there at the screen's limit, 144 pictures a second.
- **The same second must give the same bytes** in the new look as well; step 4 tested it: 24 pictures of the four scenes forwards and backwards, and a 4 s film with one worker and with three, all the same, without a card. Fire and smoke follow from the scene's second alone; leaves and stones are scattered by their place on the ground, in a fixed order.
- **Finer measured heights** ([#408](https://github.com/ChrisKre/hannibal-studio/issues/408), [#410](https://github.com/ChrisKre/hannibal-studio/issues/410)) help close mountain scenes. They wait for the Alps half.
- **What is invented:** the grain of rock and grass and the stones of the walls are drawing, not measurement. [Map](../map.md#what-no-fact-backs) lists what is built.
