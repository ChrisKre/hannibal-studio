# Renderer: what is open

## For the owner: may the graphics card draw films?

Films are drawn without the card today, because the same files must give the same film ([decisions](../../decisions.md#voice-sound-and-film)). Without it, 20 minutes at 4K take about 60 hours, reckoned.

- With the first finish, two runs on the owner's PC with a restart between them gave the same file.
- With ink plus depth, a pixel may differ now and then by one step of 255, which nobody can see ([measured](../film-and-packaging/evidence/README.md#does-the-graphics-card-give-the-same-film)). 20 minutes at 4K take roughly 3 to 4 hours there, reckoned.
- **The owner was asked on 28 December.** The rule changes only with the owner's yes.

## The steps up to the first film

The owner approved these steps on 26 December (pull request 492). Done: the old look is gone, the reference pictures, the drawing in the studio, fire and smoke, camps.

| Step | What you see afterwards | Needs first | The owner |
|---|---|---|---|
| **Film speed** | We know how long 20 minutes in 4K take | Measured | **Decides about the card** |
| **The rest of the campaign map** ([#463](https://github.com/ChrisKre/hannibal-studio/issues/463)) | Roads, towns, villages, the trail behind the army, the dashed plan, fog | | Approves |
| **Troops and people** ([#303](https://github.com/ChrisKre/hannibal-studio/issues/303), [#417](https://github.com/ChrisKre/hannibal-studio/issues/417), [#421](https://github.com/ChrisKre/hannibal-studio/issues/421)) | Scenes can use Numidians, light troops and single people | | Approves |
| **Pages** | Visual elements and Episode pages show the new look; thumbnails and title cards are drawn again | Each part as it lands | Releases the elements; a release given before the switch lapses, because the picture changed |
| **Storyboard 11 of the Rhône half** ([#375](https://github.com/ChrisKre/hannibal-studio/issues/375)) | Every shot of the refined script in the new look | Pages | **Yes to the storyboard** |
| **The Rhône half as a film** ([#336](https://github.com/ChrisKre/hannibal-studio/issues/336)) | The first finished film, with voice, sound and music | Film speed, storyboard | **Yes to the film** |

**Walls with courses of stone** come with the Saguntum episode; the Rhône half has no walls. The facts come first ([#472](https://github.com/ChrisKre/hannibal-studio/issues/472)).

**At the change between an [adventure scene](../adventure-scenes/README.md) and the map** only light and time of day must match. Both take them from `data/block-style.json`.
