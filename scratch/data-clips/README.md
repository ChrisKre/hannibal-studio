# Data clips

Prototypes of ways to show data on a map, in a plain look, for the new series of map explainers. **Not part of the studio:** no command uses them, and but for the voice they use none of its code. What they taught, and what is open: [data animations](../../docs/features/data-animations/proposal.md).

```
cd scratch/data-clips
npm install
node prep.ts                  # fetches the data once, checks it, prints every number a clip shows
node render.ts                # all clips, 1920x1080, 30 frames a second, into out/ (about 3 minutes on 4 cores)
node render.ts 2 5            # only these
node render.ts 2 --at 0,4.5   # single frames, to look at

node places.ts && node names-prep.ts      # the 89,330 German places, for episode 1
SET=names node render.ts                  # its six movements, plain
SET=night node render.ts                  # five of them as road signs at night
node board-prep.ts && SET=board node render.ts --at 0   # the 27 stills of the place names storyboard
node reich-prep.ts                        # the borders of 1937 for scene 7; its head says which map to save first
SPEED=0.7 node voice.ts licht-alle-orte licht-haken scene2      # speaks a scene, from its first beat to its last, into .cache/
node board-prep.ts && SOUND=.cache/scene2.wav SET=scene2 node render.ts   # draws it with its voice; the same up to scene12
node film-prep.ts VOICE.json && SET=film node render.ts 7   # the film on script version 2; one part of ten, 10 to 25 minutes each
```

| File | Holds |
|---|---|
| `prep.ts` | The sources with address and hash, and all sums. It warns when the data is not the state the clips were made from |
| `kit.ts` | The look, the map, text, time, and the turning of a country into a bar or a circle |
| `clips.ts` | The twelve clips. Each is drawn from its second alone, so any frame can be drawn by itself |
| `places.ts`, `names-prep.ts`, `names.ts` | Episode 1, the place names: the places, the sums and the line, the six movements |
| `names-night.ts` | Five of them in the look the owner chose, [road signs at night](../../docs/design/episode-1-look.md) |
| `board.ts`, `board-prep.ts` | The stills of the [storyboard](../../series/explainer/place-names/storyboard.md) in the same look, and the borders of the states they need |
| `scene1.ts` to `scene12.ts` | The scenes of that storyboard, each one run on the spoken text |
| `parts.ts` | What they share: road, signs, brushes, papers, figures, the flight down to the villages, the cut from one picture to the next |
| `opening.ts`, `opening-prep.ts` | The new opening, 95 seconds of drawn full pictures; its sound is made in [footage-cut](../footage-cut/README.md) |
| `returns.ts` | Five pictures of Rüterberg that come back through the film |
| `film.ts`, `film-prep.ts` | The whole film after the opening, in ten parts; which second belongs to which shot follows from the spoken words. Two parts at a time on 4 cores, each into its own `OUT` folder |
| `film-kit.ts` | What its scenes share: paper, typed words, signs with dirt, water, night |
| `film-letter.ts`, `film-names.ts`, `film-council.ts`, `film-after.ts`, `film-end.ts`, `film-maps.ts` | Its shots, by chapter, and all its maps ([which is where](../../series/explainer/place-names/pictures-and-sound.md#the-film)) |
| `voice.ts`, `spoken.ts` | `voice.ts` speaks a scene with the studio's own voice, the one place where these prototypes use the studio's code; `spoken.ts` says when a sentence or a word is spoken |
| `reich-prep.ts` | Germany in the borders of 1937, from a map by NordNordWest (CC BY-SA 3.0), and strewn points that stand for a number of places |
| `render.ts` | Chrome draws, ffmpeg encodes; the same clip rendered twice gave the same file |

The clips, the data and the packages are not in git.
