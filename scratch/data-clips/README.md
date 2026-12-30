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
node voice.ts licht-alle-orte licht-haken && node board-prep.ts && SOUND=.cache/voice.wav SET=scene2 node render.ts   # scene 2 of that film with its voice (about 5 minutes)
SPEED=0.7 node voice.ts werkstatt-auswahl werkstatt-haken scene8 && node board-prep.ts && SOUND=.cache/scene8.wav SET=scene8 node render.ts   # scene 8, with a slower voice
```

| File | Holds |
|---|---|
| `prep.ts` | The sources with address and hash, and all sums. It warns when the data is not the state the clips were made from |
| `kit.ts` | The look, the map, text, time, and the turning of a country into a bar or a circle |
| `clips.ts` | The twelve clips. Each is drawn from its second alone, so any frame can be drawn by itself |
| `places.ts`, `names-prep.ts`, `names.ts` | Episode 1, the place names: the places, the sums and the line, the six movements |
| `names-night.ts` | Five of them in the look the owner chose, [road signs at night](../../docs/design/episode-1-look.md) |
| `board.ts`, `board-prep.ts` | The stills of the [storyboard](../../series/explainer/place-names/storyboard.md) in the same look, and the borders of the states they need |
| `scene2.ts`, `voice.ts` | Scene 2 of that storyboard as one run on the spoken text. `voice.ts` speaks it with the studio's own voice, the one place where these prototypes use the studio's code |
| `scene8.ts` | Scene 8, the same way: nine drawn cases on one sign |
| `spoken.ts` | When a sentence or a word is spoken, for both scenes |
| `render.ts` | Chrome draws, ffmpeg encodes; the same clip rendered twice gave the same file |

The clips, the data and the packages are not in git.
