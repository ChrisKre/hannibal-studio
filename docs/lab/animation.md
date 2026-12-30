# Workshop: how good can animation from scripts get?

**Open.** Nothing here is decided, and no page may build on it. Issue [#817](https://github.com/ChrisKre/hannibal-studio/issues/817). The owner asked on 30 December 2026: "What's the best quality of animation we can get out of scripts and data. Can we animate like disney or close? Can we create/draw/animate real anime like movies." And: "The character should be Hannibal."

**On hold.** On 30 December 2026 the owner put drawn characters aside: "Lets put this idea on hold for now." Nobody takes it up again before he asks. His open doubts stand [at the end](#before-anyone-starts-again).

**In short:** scripts alone can make a close shot of a face that comes near a good anime. They cannot make a figure that turns, walks or fights and looks drawn. For that somebody or something must draw the poses.

## The films

All are silent, 24 pictures a second, and made by code alone: no picture tool, no video model, no bought model, no graphics card. The code: [scratch/lab/animation](../../scratch/lab/animation/README.md).

### Anime, first try: a 3D figure with ink lines

![Four shots](evidence/animation-anime.jpg)

**Turned down by the owner on 30 December 2026: "awful".** Eleven seconds, four shots: a figure of formulas with flat colours and ink on top, a cloak reckoned in the wind, the real land by the Col Clapier behind it.

- **Why it fails:** a stiff doll with tubes for limbs, a helmet where the face should be, flat colours, clouds like stamped balls, streaks that belong to nothing.
- **What an agent should learn from it:** I had judged it from small pictures and called it close. Hold the picture at full size beside the target first.

### Anime, second try: a face drawn line by line

![Hannibal in the snow](evidence/animation-drawn.jpg)

The owner's target was a still from a serious historical anime: a close shot of a face behind a blade. It is not kept here, because it is not ours; only its way of drawing was followed. Nine seconds: Hannibal opens his eyes, his look hardens, he raises the blade. The owner gave no verdict on it before he put the idea on hold.

- **How:** every line, shadow and lock of hair is a curve in the script. Each point of the face has a depth, so the drawing can turn a little. Few cold colours, one hard shadow, soft light, everything behind him out of focus.
- **Works:** the look, the eyes, the light, hair in the wind.
- **Weak:** he can only be seen from the front, and it is a living picture more than animation. The target has finer lines and richer cloth.
- **Seen only as still pictures** by the agent that made it.

### Feature film: Hannibal and the snowflake

Eleven seconds, finished only as a small version of 480 × 270; the large one was stopped halfway when the idea went on hold.

![Eight moments](evidence/animation-sneeze.jpg)

- **How:** the face is sculpted anew for each picture from 20 numbers, such as jaw, brows and lids. The acting is a table of about 300 values, set by hand in the script. Crest, cheek guards and helmet follow by springs. Blender lights it like a film.
- **Works:** the joke is told without a word: he waits, notices, holds his breath, sneezes, is ashamed, plays stern. Skin, bronze and light.
- **Weak:** beard and brows look like clay, there are no hands and no body, and it is one gag from one angle.
- **It is no scene for the series:** adventure scenes are serious and dark ([rules](../features/adventure-scenes/README.md#rules)).

## What scripts alone can and cannot do

| | Scripts alone | What would help |
|---|---|---|
| A face from the front, eyes, brows, hair, breath, snow | Yes, shown | |
| Light, weather, real land behind | Yes, shown | |
| A round 3D figure that acts with its face | One gag, shown | |
| Another angle, another person | Each is drawn anew in code, hours of work | A picture tool, about $0.11 for a 4K picture |
| Walking, fighting, hands, several people | No, the first try shows it | Drawn key poses, or a video model |
| Speech | Not tried | |

**A measure for the effort:** a feature animator makes [about five seconds a week](https://bucksanimation.blogspot.com/2022/04/how-many-seconds-per-week.html) (one teacher's figure). Four seconds of a crowd by Ghibli took [a year and three months](https://guides.justwatch.com/us/studio-ghibli-the-wind-rises-animation-scene-explained).

**Recommended, not decided:** the picture tool draws the key poses in the style of the second try, and code brings them to life. That is the way the [adventure scenes](../features/adventure-scenes/README.md#how-a-character-is-made) already describe, with a better style and more movement.

## Cost and licences

- **Money:** nothing was spent.
- **Reckoning time:** the drawn face took about six minutes on four processors, the 3D anime about a quarter of an hour, the sneeze would have taken well over an hour and a half in 1280 × 720.
- **Licences:** films made with Blender [belong to whoever made them](https://www.blender.org/about/license/). The heights are free with the credit in `data/provenance.json`.
- **A second language:** all of it is Python, against our rule of one language. In the studio only finished clips would be used, or the drawing would have to be written anew.

## Not proven yet

- **Google's video model.** The owner allowed up to $5 with our picture of Hannibal. The account had no credit left, so nothing ran and nothing was sent through. The two scenes are written as orders ([prompts](../../scratch/lab/animation/prompts/anime.txt)). The list price was $0.07 a second at 720p on 30 December 2026.
- **Movement from recorded people** instead of set by hand might help a 3D body. Free collections exist; their terms for a channel that earns money are not checked.
- **Sound.** The films are silent.

## Where it could serve

**Adventure scenes**, 10 to 30 seconds, already meant to look like a dark anime. The best fit: the council at the Rhône in episode 4, where a face weighs what to do while the narrator speaks.

**Found on the way, for [idea 7](ideas.md#7-can-you-see-italy-from-up-there):** by today's heights the plain of the Po, more than 25 km away, can be seen from standing height at points 160 to 380 m from the saddle of the Col Clapier, in clear air. Hoyos says no pass an army could use has such a view (fact `hoyos-no-pass-shows-the-plain`). This was one quick reckoning at 30 m, not checked again, and changes nothing until someone does.

## Before anyone starts again

The owner's words, 30 December 2026, and what answers them so far:

- **"It only makes sense if we can draw the characters consistently."** Drawn by script, the figure is one file and stays the same, but only from the front. Drawn by a picture tool, sameness over many poses is untested. A test: one base picture, ten poses made as edits of it, shown to someone who must sort them from pictures of another man.
- **"What types of animations could we do?"** The [table above](#what-scripts-alone-can-and-cannot-do).
- **"Maybe its a style break."** Untested. No drawn shot was ever cut into one of our map scenes.
- **"Would these scenes actually add something to the whole video?"** Untested. A fair test: the same map scene twice with the same voice, once with the drawn shot and once without.
