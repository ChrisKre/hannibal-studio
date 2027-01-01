# Four dives into the map

**Open.** Nothing here is decided, and no page may build on it. Trials for round 1 of the reference piece ([#978](https://github.com/ChrisKre/hannibal-studio/issues/978)): the camera goes from Scipio and Hannibal at 300 km down to the standoff at 24 km, over two differently drawn maps.

![From top to bottom: D as it is now, D in its first version, A. All on the new land](evidence/dive-2.jpg)

| Clip, 6 seconds | What happens | Does the river stay? |
|---|---|---|
| [D: the spot](evidence/dive/d-spot.mp4), new land | The close map opens at the crossing at 200 km, beside Hannibal's banner, with a soft ragged edge, and grows until it fills the picture. The far map blurs. 1.9 seconds | At the crossing and at the upper edge, yes. At the lower edge it still fades out beside the blurred far one, for most of a second |
| [D, the way back](evidence/dive/d-spot-back.mp4), new land | The same backwards: the close map shrinks into its spot | The same |
| [A: low cloud](evidence/dive/a-cloud.mp4), new land | Clouds close at the sides, a lane along the river stays open, the maps change in it | Yes, all the time |
| [B: the page](evidence/dive/b-page.mp4), old land | The land burns to a page, the camera sinks over the drawing, the page burns off at the crossing | Yes, as ink |
| [C: closed cloud](evidence/dive/c-closed-cloud.mp4), old land | The cloud closes completely, and the maps change with a cut at 56 km | No, gone for about a second |

**Recommended now: D.** It shows the standoff while the eye still sees where it lies, it says openly that this is a closer map, and it needs the fewest special parts. The way back costs no new drawing. A stays the finer choice for a rare, slow dive that follows the river. B says "this is not happening now", and here it is happening; C is the fallback.

![The first pictures of A, B and C from top to bottom, on the old land](evidence/dive.jpg)

## How the river stays in A and B

The far map draws the Rhône up to 15 km beside the close map's line. In A, for about one second (from 112 to 55 km wide), both pictures are bent, so that both rivers lie on one line that wanders from the first course to the second. The colours of one map go over into the other's in the same second. Only the river is matched: hills and side rivers still change, and in A the cloud hides most of that.

## What each needs in a film made of two scene files

| | D | A | B | C |
|---|---|---|---|---|
| Both maps drawn for the same second | 1.9 s | 1.0 s | 1.3 s | No |
| Overlapping spans in the cutter | Yes | Yes | Yes | No, a cut under cloud |
| Matched places, per dive | One: the crossing | 11 on the river, chosen by hand here | 11 | None |
| The close map shown wider than its land | No, never wider than 44 km | Yes, from 112 km; clouds hide its edge | Yes, from 150 km | No, it starts at 56 km |
| New drawing | A soft, ragged, round mask and a blur, over two finished pictures | Clouds with an open lane, bent maps, matched colours | A page over the whole picture whose grain grows finer with the dive | Clouds that close |

**D compared with A.** D joins two finished pictures: each scene file is drawn as it is, then the close one is scaled and cut out. So the film needs the same second from both files for 1.9 seconds, a point that is the same place on both maps, and the camera's width from both. It needs no bent river and no matched colours, and works at any place. Until the close map is 44 km wide, one still of it, made smaller, is enough. The far map can be a still too, once it is blurred. A needs all that is special to this one valley.

All need the camera's place converted from one map to the other, the same light on both sides, and the same armies. In A, B and C the far ones are gone before the change and the close ones come after it; in D the far ones blur away with their land and the close ones stand there from the start. [Hannibal Studio's reading of the code](https://github.com/ChrisKre/hannibal-studio/issues/975#issuecomment-8257440615) says what the film lacks for a change under cloud.

**The hint to meet at 56 km is right** for the studio as it is: wider than that it quietly narrows and moves the view of the close map. The trials A and B switch that off in their own page.

## Not proven

- Nobody but an agent has looked at the clips. From picture to picture the changes in A and D have no jump that can be measured; whether a viewer likes them is the owner's to judge.
- The clips are 960 × 540. In a large picture the soft far map shows more.
- A and D stand on the new land ([#976](https://github.com/ChrisKre/hannibal-studio/issues/976)), but have today's blocks and light: the lines of the standoff ([#977](https://github.com/ChrisKre/hannibal-studio/issues/977)) and brighter views come later. B and C were not drawn again.
- In D the crossing of the close map lies 4 km beside that of the far map. It slides to its place while the spot grows.
- The camera of D follows A for a second and a half, then falls faster (from 200 to 28 km in 1.9 seconds) and rests from second 3.8.
- The first version of D opened at 134 km, after the banners had gone, so the far map was empty for half a second, and its edge was hard and almost a rectangle. [What the film needs to show D](https://github.com/ChrisKre/hannibal-studio/issues/978) stands in the issue.
- Clouds, the places of camps and units, and the numbers of units are invented. The dive has no sound.
- The close map ends darker than the far one begins. That is its own light today.

## Make them again

With the stages `campaign` and `rhone-crossing` built, about fifteen minutes on a cloud machine:

```
node scratch/lab/dive/make-river.mjs
for m in "far 0 3.8" "near 2 6" "bare 0.32 2" "wide 1.2 3.56" "spot 2.96 6"; do node scratch/lab/dive/film.ts plates PLATES $m; done
for h in cloud page cover grow back; do node scratch/lab/dive/film.ts mix PLATES $h.mp4 $h; done
```

`far`, `near` and `bare` serve A, B and C; D takes `far` up to second 1.2, then `wide` and `spot`.
