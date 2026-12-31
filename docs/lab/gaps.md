# What the videos still miss

**Open.** Nothing here is decided, and no page may build on it. The owner asked on 31 December 2026 for a workshop on "blindspots and things we're still missing for engaging videos", for the Hannibal and the Caesar series; the map explainers are left out at his word. The list of all ideas is [ideas](ideas.md), numbers 11, 44 and 45.

| Gap | Idea | Effort (guess) | Recommended |
|---|---|---|---|
| The narrator never falls silent | [Let the picture speak first](#let-the-picture-speak-first) | S | Build it, first in the Rhône film |
| Nothing real from the time is seen | [One real thing in every episode](#one-real-thing-in-every-episode) | S per object | Build it for the Rhône film, then decide for the series |
| No stranger has watched anything | [Five strangers](#five-strangers-before-we-polish-more) | S, the page exists | Do this first |

## What was measured

The Rhône film (`rhone-uebergang-d`, both scenes, as on `main` at `cf5adaf7`) was drawn whole, one picture a second, and watched with its mix.

- **The voice fills 92 %** of 641 seconds. The only silences longer than a second lie in the fight from 5:36 on: 2.7, 9, 7 and 14.8 seconds. Everywhere else the pause between two beats is 0.6 seconds, because the scenes' timing says so.
- **One of 1,533 beats** in the 34 scripts of both series has a `pace`, the field that lets a beat last longer than its words. Several storyboards ask for silences of one to four seconds; no script carries them.
- **Five views** in the whole film, all from above. The longest stays from 6:57 to 8:59.
- **The title** comes after 38 seconds; the trap at the river begins at 3:01.

## Let the picture speak first

![Today the narrator goes on, in the trial he is silent](evidence/gaps-silence.jpg)

- **In one sentence:** about three times an episode the narrator stops, something visible happens with its own sound, and only then he names it.
- **Why a viewer would care:** he finds out before he is told.
- **The trial:** the turn at the Rhône. The camp burns, the shouting begins, and after ten seconds the voice says "Ihr Lager brennt." The sentence before it, "Doch dann bricht hinter den Volcae Geschrei los", is left out, since one hears it.
- **Reuse:** `pace` in the script, the scene's sounds. No new code.
- **Unproven:** the number three, and that it holds viewers. An agent mixed the sound and cannot hear it.
- **How the clip was made:** `uebergang-geschrei` set to 15 seconds in a copy of `content/voice/rhone-uebergang-d.json`, `npm run film` from 321.5 to 350.5, the scene's sounds with `npm run sound -- wav rhone-am-fluss OUT.wav --mute voice`, shouting, fire and the late voice laid over it with ffmpeg.

## One real thing in every episode

![A silver coin with an elephant, struck in Spain](evidence/gaps-coin.jpg)

- **In one sentence:** once an episode the film stops for 20 seconds at a real object of the time, with its size and where it comes from.
- **Why a viewer would care:** the channel promises that all of it is sourced, and he never sees a source. It is also the only picture that is not a map, and a coin brings a face nobody had to draw.
- **The trial:** a quarter shekel, 13 mm, struck in Spain 237 to 209 BC, before the elephants cross the Rhône. [Photo and description](https://de.wikipedia.org/wiki/Datei:Carthage,_quarter_shekel,_237-209_BC,_SNG_BM_Spain_102.jpg); the British Museum has [one like it](https://www.britishmuseum.org/collection/object/C_1914-0207-3).
- **What holds:** mint, dates, size, from those pages. **Guesses:** that a man at the Rhône carried one (the voice says "vielleicht"); the light is ours. No fact of ours exists yet for this coin, so its sentences are unchecked.
- **The head:** laurelled, with a club, the sign of Melqart. Some suspect a [hidden portrait of Hannibal](https://artsandculture.google.com/asset/hispano-carthaginian-triple-shekel/mQGp4BRTX17RNg?hl=en); a film may not say that he is it.
- **Leads for other episodes, not checked:** ship rams and a [helmet](https://arkeonews.net/sicilian-seas-yield-rare-roman-helmet-from-241-bc-naval-clash/) from the sea battle of 241 BC (Hannibal 1); a coin of 48 BC with the head of a [Gallic captive](https://slll.cass.anu.edu.au/classics-museum/catalogue/objects/denarius-l-hostilius-saserna-196679) (Caesar).
- **Touches a decision:** pictures of a war series come from the film's own code ([the look](../decisions.md#the-look)). A real photo would be an exception, and only the owner can make it.
- **Licence:** the photo is by Classical Numismatic Group, Inc. (www.cngcoins.com), [CC BY-SA 2.5](https://creativecommons.org/licenses/by-sa/2.5/), and so is our picture of it above. Whether a film that uses it has to be shared the same way is not settled; better take photos without that condition.

## Five strangers, before we polish more

![The test page](evidence/gaps-screening.jpg)

- **In one sentence:** a page plays the draft, the viewer presses a key when it drags, when he is lost or when he would leave, and the marks land on the sentences.
- **Why:** nothing is published, so nobody knows where people stop. One maker who shows his numbers lost [41 % and 43 %](https://jhaguemedia.com/blog/youtube-audience-retention) of his viewers in the first 30 seconds of two videos. The [plan](../plan.md#2-the-whole-alps-video-milestone-2-alps-video) asks for five viewers already.
- **How it works:** in German, without an account. Each viewer copies one line and sends it; the lines pasted together are counted. Nothing is stored online.
- **Unproven:** whether five people are enough to see anything, and friends are kind. The picture jumps once a second, so it tests story and pace, not movement.

## What the other projects named

Asked by the lab's coordinator on 31 December, as opinions: the final voice, a strong first half minute (three of five), close views and a turning point in fights, a rule for how often effects come, sound for cards and transitions, faces for Caesar. These have owners and are not repeated as ideas here. All of them suggest finishing something short first.

**One risk nobody named:** YouTube pays nothing for videos that are [made from a template or feel interchangeable](https://support.google.com/youtube/answer/1311392?hl=en), and names mass-made AI videos as an example. A computer voice alone is not named there. A different shape for each episode is our protection.

