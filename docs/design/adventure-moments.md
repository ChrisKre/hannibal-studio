# Design topic: one style for the map and the adventure moments

**Status: open.** Map lane with Scene and Script, December 2026. Discussions: [#442](https://github.com/ChrisKre/hannibal-studio/issues/442), [#446](https://github.com/ChrisKre/hannibal-studio/issues/446). It builds on [the adventure style](adventure-style.md) and [formations](formations.md). Nothing here is built.

## The owner's direction

25 December: the owner picked "Cartoon map + adventure moments": the map stays the main picture, with formations and heroes from high above, and two to four moments an episode are told like an adventure game. Then he asked how the moments are created, and how the cartoon map can be adjusted so that the style fits.

![The same style as a map by day, a map at dusk, an adventure moment and a close-up](adventure-moments/one-style.jpg)

A clip of 13 seconds goes from the map into a moment and back (`map-depth/one-style/map-to-moment.mp4` in the project files, no sound).

## What changes on the map

![The cartoon map before and after](adventure-moments/before-after.jpg)

| Rule | Map before | Now, both pictures |
|---|---|---|
| Line | dark violet ink | the same ink for map, moments and close-ups |
| Shadow and light | one hard step each | the same step, from the upper left, also on elephant, raft and faces |
| Colour | bright, light blue water | the moments' deeper greens, blue water, warm grey rock |
| Time of day | noon only | the map takes the light of the moment it cuts to: here dusk with camp fires |
| Persons | small eyes, no nose | one head for all sizes: large eyes, large nose, heavy brows. The rider on the map, the standing man and the close-up are drawn by the same code |
| Things | drawn once per picture | the elephant of the moment is the elephant on the map; the map's trees stand in the moment |
| The way over | a cut | the light changes, the camera goes closer, a circle closes and opens |

This is direction 1, "clean cartoon", of [formations](formations.md#the-style-has-to-change-third-round-open). Directions 2 and 3 would need the moments redrawn.

## How a moment would be made

| Step | Who | What |
|---|---|---|
| 1 Find it | Agent, in the beat sheet | A place where the sources hold a choice, a puzzle, a pack list or a strong reaction. Each line of the choice names its fact. No fact, no line |
| 2 Yes to the moments | Owner, with the beat sheet (a yes that exists already) | He sees two to four moments and why they are there |
| 3 Words | Agent | The narration, and the line in the tablet. They never say the same. Figures do not speak invented words |
| 4 Picture | Agent, in code | New per moment: usually one backdrop, one or two props, the person's expressions. Reused: persons, animals, trees, tablet, choice list, pointer |
| 5 Time | Agent | Clicks and expressions are set on the recorded voice, sounds on the clicks |
| 6 Check | Agent, then owner with the storyboard (exists already) | Stills of each click; the usual checks for facts, pace and colour |
| 7 Film | Studio | Rendered like every other scene |

Nobody draws by hand. An expression is four settings: brow, look, mouth, blink. So a new face for a beat is a line in the scene file, and a corrected fact changes the picture without redrawing.

**Four kinds are enough to start:** puzzle (use this with that), council (a list of choices), pack list (what there is, with the source's number), reaction (a close-up alone).

## Measured

- Map frames at 1920 × 1080: 104 frames in 63 s with three browsers on 4 cores without a graphics card.
- Moment frames at 1920 × 1080: the whole clip of 317 frames was put together in 17 s with one browser.
- Not measured: how long an agent needs for a finished, checked moment.

## Weak points

- **Faces** are the hardest part for code. A person who draws would do better; three or four expressions per commander could come in as files.
- **The map's men still stand still** in this style. Walking and fighting exist only in the earlier look.
- **The large eyes are funny.** A serious scene such as Cannae needs a calmer setting of the same face. Not tried.

## What is invented here

Face, helmet, crest, clothes and flag sign; the dusk and the camp fires; the exact spot. The river on the map is another valley and stands in for the Rhône, because the Rhône's ground is not prepared in this look. That the elephants obey as far as the water, and that earth on the rafts makes them walk on, is Polybius 3.46. The empires' greens and reds are brighter than the decided ones.

## Questions for the owner

1. **Is this the style for both?** Recommended: yes. It settles the open choice between the three cartoon directions.
2. **How funny may the faces be?** Recommended: large eyes in moments, calmer ones when people die.
