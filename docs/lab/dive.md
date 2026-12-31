# Two dives into the map

**Open.** Nothing here is decided, and no page may build on it. Trials for round 1 of the reference piece ([#978](https://github.com/ChrisKre/hannibal-studio/issues/978)): the camera goes from Scipio and Hannibal at 300 km down to the standoff at 24 km, and two differently drawn maps have to look like one.

![A, B and C from top to bottom](evidence/dive.jpg)

| Clip, 6 seconds | What happens | Does the river stay? |
|---|---|---|
| [A: low cloud](evidence/dive/a-cloud.mp4) | Clouds close at the sides, a lane along the river stays open, the maps change in it | Yes, all the time |
| [B: the page](evidence/dive/b-page.mp4) | The land burns to a page, the camera sinks over the drawing, the page burns off at the crossing | Yes, as ink |
| [C: closed cloud](evidence/dive/c-closed-cloud.mp4), for comparison | The cloud closes completely, and the maps change with a cut at 56 km | No, gone for about a second |

**Recommended: A.** It is the only one in which the eye never loses the river and nothing gets a second meaning. If two maps in one picture are too much work for the reference piece, C is the fallback. B looks strongest by itself, but a page says "this is not happening now", and here it is happening.

## How the river stays

The far map draws the Rhône up to 15 km beside the close map's line. For about one second (from 112 to 55 km wide) both pictures are bent, so that both rivers lie on one line that wanders from the first course to the second. The colours of one map go over into the other's in the same second. Only the river is matched: hills and side rivers still change, and in A the cloud hides most of that.

## What each needs in a film made of two scene files

| | A | B | C |
|---|---|---|---|
| Both maps drawn for the same second | 1.0 s | 1.3 s | No |
| Overlapping spans in the cutter | Yes | Yes | No, a cut under cloud |
| Matched places on the river, per dive | Yes, 11 chosen by hand here | Yes | No |
| The close map shown wider than its land | Yes, from 112 km; clouds hide its edge | Yes, from 150 km | No, it starts at 56 km |
| New drawing | Clouds with an open lane | A page over the whole picture whose grain grows finer with the dive | Clouds that close |

All three need the camera's place converted from one map to the other, the same light on both sides, and armies that are gone before the change and come back after it. [Hannibal Studio's reading of the code](https://github.com/ChrisKre/hannibal-studio/issues/975#issuecomment-8257440615) says what the film lacks for a change under cloud.

**The hint to meet at 56 km is right** for the studio as it is: wider than that it quietly narrows and moves the view of the close map. The trials A and B switch that off in their own page.

## Not proven

- Nobody but an agent has looked at the clips. From picture to picture the change in A has no jump that can be measured; whether a viewer notices it is the owner's to judge.
- The clips are 960 × 540. In a large picture the soft far map shows more.
- Drawn on today's land and with today's blocks, before the new land ([#976](https://github.com/ChrisKre/hannibal-studio/issues/976)) and the wider blocks ([#977](https://github.com/ChrisKre/hannibal-studio/issues/977)).
- Clouds, the places of camps and units, and the numbers of units are invented. The dive has no sound.
- The close map ends darker than the far one begins. That is its own light today.

## Make them again

With the stages `campaign` and `rhone-crossing` built, about ten minutes on a cloud machine:

```
node scratch/lab/dive/make-river.mjs
for m in "far 0 3.8" "near 2 6" "bare 0.32 2"; do node scratch/lab/dive/film.ts plates PLATES $m; done
for h in cloud page cover; do node scratch/lab/dive/film.ts mix PLATES $h.mp4 $h; done
```
