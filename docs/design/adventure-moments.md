# Design topic: one style for the map and the adventure moments

**Status: open.** Map lane with Scene and Script, December 2026. Discussions: [#442](https://github.com/ChrisKre/hannibal-studio/issues/442), [#446](https://github.com/ChrisKre/hannibal-studio/issues/446). It builds on [the adventure style](adventure-style.md) and [formations](formations.md). Nothing here is built.

## The owner's direction

25 December: the owner picked "Cartoon map + adventure moments": the map stays the main picture, with formations and heroes from high above, and two to four moments an episode are told like an adventure game. Then he asked how the moments are created, and how the cartoon map can be adjusted so that the style fits.

## First try: one clean cartoon (rejected)

![The rejected cartoon: map by day, map at dusk, a moment, a close-up](adventure-moments/one-style.jpg)

The owner said no the same evening. The terrain of the earlier round was better; the troops had failed there only because they were flat. He wants "an anime 3D style", keeps the adventure scenes, and wants faces and style "serious, dark, fierce", with *Attack on Titan* as the example of the mood. The mood is the reference; no character, uniform or picture of that series is copied.

## Second try: dark anime in 3D (tone liked, men on the map rejected)

The owner likes the dark, serious tone and the adventure scenes and keeps both. On the map the men moved unrealistically, Hannibal was too big, and he could not see how to edit it. The map goes on with [formations of small squares](square-formations.md).

![Map, river moment, close-up and the 3D figures](adventure-moments/dark-anime.jpg)

A clip of 11 seconds, no sound: `map-depth/dark-anime/dark-anime.mp4` in the project files.

| Rule | What it does |
|---|---|
| Real 3D for all | Men, riders, elephants, trees and ground are bodies in one space. They hide each other and throw shadows on each other |
| The earlier terrain | The shaded ground from the measured heights, with bare earth and grass, darker and with a low, hard sun |
| Two tones and ink | Light and shade meet in a hard edge; a pen line of changing width; pen strokes in the dark places |
| Dark palette | Cold shadows, warm low light, muted colours. Only the side colours are strong |
| Same figures everywhere | The river moment uses the map's figures, seen from the ground. The map itself stays seen from high above (60 degrees) |
| Close-ups are drawn | A face in ink, half in shade, eyes under the helmet's rim. Settings: where the eyes look, light, distance |
| The tablet | Black iron instead of the wooden board; the objects in the slots are the 3D models |

**What it costs the studio:** the film and the editor draw in Canvas 2D today. This look needs a 3D renderer for both ([editor performance, #439](https://github.com/ChrisKre/hannibal-studio/issues/439)), so it is a rebuild of the drawing, not a new palette. It would also replace the painted look.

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

Nobody draws by hand. A corrected fact changes the picture without redrawing.

**Four kinds are enough to start:** puzzle (use this with that), council (a list of choices), pack list (what there is, with the source's number), reaction (a close-up alone).

## Measured

- 274 frames at 1920 × 1080, drawn 1.25 times larger, 2.7 s a frame and browser, four browsers at once on 4 cores without a graphics card: about three minutes for 11 seconds. On a computer with a graphics card it should be much faster; not tried.
- Not measured: 4K, the owner's PC, an agent's time for a finished, checked moment, whether two runs give the same bytes.

## Weak points

- **Only one drawn face exists**, seen from the front. Other commanders and other angles have to be drawn one by one, and a person who draws would do better.
- **3D faces are masks.** They hold at the size of the river scene, not closer.
- **Marching works, fighting is not tried** in 3D. All men march in step.
- **Small on wide maps.** At more than about 600 m of picture width the men become specks; the pennants have to carry the body.
- **Dark pictures on phones** need a check in daylight.

## What is invented here

Faces, helmets, crest, clothes and flag sign; the rearing horse and the sword; Hannibal watching the elephant; dusk and clouds; the exact spot. The river on the map is another valley and stands in for the Rhône. That the elephants obey as far as the water, and that earth on the rafts makes them walk on, is Polybius 3.46.
