# Design topic: a map with depth

**Status: open.** Workshop 4 of December 2026 (Map lane). Nothing here is decided or built. Discussion: [#407](https://github.com/ChrisKre/hannibal-studio/issues/407). To try the looks live and measure them on your own PC: [Map depth looks](https://claude.ai/artifact/XGaci5FxbouiSR5jU6hKnt) (private page).

**Since 26 December 2026** the ground is dark, serious and 3D, with ink edges, one low sun and real shadows ([block style](../style.md#the-block-style), decided, not built). Of the looks below that settles the direction towards B. The finer heights and the tree data this page asks for matter more than before.

**Decided on 25 December ([decisions](../decisions.md)): no tilted camera.** Look C is out; it stays below only as a record of what was compared. A or B is open.

## The problem

The owner finds the map too flat ("too 2D") and asks for 2.5D, with mountains as the test case. The page compares ways to get there, with pictures of the same four places.

## Recommendation in short

1. **Repaint the ground first** (look A). It gives most of the gain in mountains, keeps today's camera and fits any editor architecture.
2. **Let the mountains stand up** (look B) on the campaign map and on marches. North stays up, distances stay true, and signs stay easy to read.
3. ~~Keep the tilted camera (look C) for single shots.~~ Dropped by the owner.

All three can come from one renderer, because only the camera's matrix differs. The owner picks from the pictures; the questions are [at the end](#questions-for-the-owner).

## The three looks

Same measured ground, same paint, same invented woods. "Today" is the studio's own painted look from the repo on 25 December. The counters are placed by hand to judge the picture and claim nothing; today's pictures carry none.

| | A From above | B Standing mountains | C Tilted camera |
|---|---|---|---|
| What it is | Today's view with new light, rock, snow and tree shadows | Every point moves north in the picture by its height ("plan oblique") | A real camera, tilted about 50°, over the measured ground |
| Depth in mountains | Good | Very good | Strongest |
| Depth on a plain | Little | Little | Some: the ground recedes |
| Distances and directions | True everywhere | True on level ground; a point sits north of its place by its height | Change with distance |
| What gets hidden | Nothing | Ground just north of a ridge | Everything behind a ridge, troops too |
| Counters, labels, borders | As now | As now, lifted by the ground's height | Foreshortened, or upright signs that need new rules |
| Cost | Repaint the ground | Also a mesh, and picking that knows heights | Also a tilted camera in the scene format, the projector, picking and tile choice |

![Campaign, 640 km wide](map-depth/campaign.jpg)
![Valley, 26 km wide](map-depth/valley.jpg)
![Ambush in the mountains, 6 km wide](map-depth/berg.jpg)
![Battle on the plain, 8 km wide](map-depth/cannae.jpg)

The owner likes these looks but found that the counters clash with them. How troops could fit is explored in [troops as small formations](formations.md).

Full-size pictures and two clips are in the project files under `map-depth/stills/`; the throw-away code is under `map-depth/code/`.

## Findings

### Today's flatness has causes that can be fixed

- **Heights are stored in one byte.** `src/map/build.ts:311` keeps the square root of the height in 255 steps. By calculation one step is about 25 m at 2,500 m on the Alps stage, 27 m on the campaign stage and 3 to 7 m on the crossing stage. The painter takes slopes and shadows from these steps (`terrain` in `src/web/painted.ts`), so high, gentle ground shows terraces: see the plateau in the valley picture. Bug [#408](https://github.com/ChrisKre/hannibal-studio/issues/408). Any mesh needs finer steps too.
- **One lamp, one paint.** The light comes from one direction, and rock, meadow and snow share one brown scale. Shadowed sides go dark and lose their ridges.
- **30 m heights are soft close up.** In a picture 2.6 km wide the gullies disappear; with 1 to 5 m heights they return.

![The same slope from 30 m heights and from 1 to 5 m heights](map-depth/heights.jpg)

- **GLO-30 also contains trees and houses.** On the ambush view it lies 15 m or more above the national terrain models for one cell in twenty (median difference 0.6 m). The national models show the bare ground.

### What was rejected before, and what was liked

- On 8 December the owner parked the 2.5D close-ups C1 to C3 (project files `storyboard/rhone-v2/`) until he sends pictures of what he wants. **His reasons are not on record.** My reading: toy-like boats with flat shading and ink outlines on an empty, hand-made meadow, with a tilt-shift blur. This workshop has no props, outlines or blur, and shows real ground ([#167](https://github.com/ChrisKre/hannibal-studio/issues/167), [#221](https://github.com/ChrisKre/hannibal-studio/issues/221)).
- On 6 December he liked all effects of the mock-up film "take 4". One of them was a flight over tilted real heights, in plain grey.
- His reference `berge.png` is seen from above. Its depth comes from craggy light and dark rock, dark clumped woods and crisp ridges. Look A aims at that.

### Techniques

| Technique | Gives | Verdict |
|---|---|---|
| Light from several directions | Ridges stay readable on the shadow side | Used in A to C |
| Darker hollows (ambient occlusion, sky-view factor) | Valleys read as deep | Used, as an approximation at four widths; a true sky-view factor was not tried |
| Thrown shadows | Peaks read as high | Used, softer than today |
| Colour and texture by height and steepness | Meadow, rock and snow look different | Used: beds and fall-line streaks on rock, snow above a noisy line |
| Fewer, broader ridges at campaign scale | The Alps read as ranges, not crumpled paper | Used; the first try without it was too busy |
| Plan oblique relief | Mountains stand up while the map stays a map. Known from hand-drawn maps and described for digital ones by [Jenny and Patterson](https://cartographicperspectives.org/index.php/journal/article/view/cp57-jenny-patterson) | Look B |
| True 3D mesh with perspective | Horizon, foreground, camera flights | Look C |
| Trees as small standing pictures | Scale and depth, most of all on plains | Used; crowns from above in A, standing in B and C |
| Roads and rivers draped on the ground | Follow the relief without extra work, because they are painted into the ground | Rivers shown; roads not tried |
| Tilt-shift blur, ink outlines | Miniature look | Left out: part of the parked look |

**Mountains.** At campaign scale the heights must be generalised and exaggerated (4.5 times here), or 4,000 m vanish in a picture 640 km wide. Close up no exaggeration is needed, and the detail comes from finer data.

**Plains.** Relief adds almost nothing at Cannae, even 2.6 times exaggerated. There, depth has to come from tree shadows, river banks, field edges and the troops. Tilting helps more than any relief paint.

### Better data exists for almost every theatre

All of these allow use in videos that earn money, with a credit. Licences were read from the providers' pages where linked, otherwise from [Mapterhorn](https://source.coop/mapterhorn/mapterhorn)'s attribution list.

| Theatre | Finest free heights found | Licence |
|---|---|---|
| Rhône, French Alps | RGE ALTI 1 m; [LiDAR HD 0.5 m](https://www.data.gouv.fr/datasets/mnt-lidar-hd) | Licence Ouverte 2.0 |
| Italian side of the western Alps, upper Po, Ticinus | Piedmont 5 m, Lombardy 5 m, Aosta 2 m | CC BY 4.0 |
| Trebia, Trasimene, Cannae, Metaurus, Capua | [TINITALY 1.1](https://tinitaly.pi.ingv.it/Download_Area1_1.html), 10 m; finer regional data not looked into | CC BY 4.0, with a citation |
| Sicily | 2 m | CC BY 4.0 |
| Spain (New Carthage, Saguntum, Ebro) | MDT 2 m and 5 m | CC BY 4.0 |
| Zama, Carthage | **Nothing finer than GLO-30 found.** The 30 m TanDEM-X model names scientific use in its licence title, so it is out until someone reads the terms | As today |

- **Fetching.** Mapterhorn collects these models as tiles on a public Amazon bucket, reachable from the cloud. Its files change over time, so a build must record each tile's hash, or use the national originals.
- **Finer data also shows more of today:** dams, road cuttings, quarries and moved rivers. Each close stage needs a look for them, and a line in [What no fact backs](../map.md#what-no-fact-backs).
- **Land cover.** [ESA WorldCover](https://zenodo.org/records/7254221) (10 m, CC BY 4.0) shows today's fields and towns, not 218 BC. A map of [potential natural vegetation](https://zenodo.org/records/3526620) (250 m) could make the invented woods more plausible, but its licence is CC BY-SA, which asks for the same licence on adaptations. It is not recommended without a clear answer on that.

### One renderer can draw all three, and gave the same bytes twice

The prototype is one WebGL2 scene: a ground mesh, one painted sheet, trees and blocks. Measured in the cloud (4 cores, no graphics card, headless Chromium with SwiftShader, which draws WebGL on the processor):

| Measured | Result |
|---|---|
| Same bytes | 12 pictures (3 looks, 4 places, 1920 × 1080) identical in two separate browser runs |
| One frame, 1920 × 1080 | 1.2 to 1.8 s |
| One frame, 3840 × 2160 | 1.6 to 2.9 s |
| Film clip, 1280 × 720 with 4× smoothing | 0.9 s a frame, including the JPEG |
| Painting the ground of one place | 23 to 49 s, once per place and light, in throw-away Python |

- For comparison, today's painted film took about 3.65 s a frame per worker at 4K, with three workers side by side (project notes of 15 December). SwiftShader uses all cores, so per computer the film is **not** clearly faster; it gains depth, not speed.
- **Not measured:** a graphics card, the owner's PC, and whether another processor gives the same bytes. The live page has a "Measure speed here" button.

### Fit with the rules

| Rule | A | B | C |
|---|---|---|---|
| A frame follows from the scene file and its second | Yes | Yes | Yes, with tilt and direction as camera keys |
| Same input, same film | Yes | Measured on one computer | Measured on one computer |
| GPU off for films | Yes | WebGL on the processor needs different Chrome flags: a rule change | As B |
| Layout at 720 units | Yes | Yes | Text stays in screen units; ground units vary with distance |
| Decided look ([style](../style.md)): palette A, evening light, hatched land, Gilded realms | The palette moves towards green and grey: **needs the owner's yes** | As A; realm plates must be draped | As B |
| Nothing shown without a fact or a mark | Rock texture and snow line are new choices | Exaggeration is one too | As B |

The realm plates, the light ladder and night were **not** drawn in the new looks.

### Fit with the editor architecture (Workshop 1)

Workshop 1 leans towards WebGL2 and confirms that a mesh and a tilted camera fit it (its page is still being written on its own branch). Look A can also be painted for today's Canvas 2D. B and C need WebGL for the film too, so choosing them favours one WebGL renderer for preview and film over two separate ones.

Costs of C that Workshop 1 names: labels and marks go through one flat projector (`src/web/frame.ts:400`), and picking, dragging and tile choice (`tilesIn`, `src/web/land.ts:299`) assume a flat view. B needs a smaller version of the same change.

## Options

| Option | For | Against |
|---|---|---|
| 1. A only | Smallest step; no new camera; works before the editor is rebuilt | Still a view from above |
| **2. A, then B as the standing view (recommended; C for single shots is dropped)** | Each step is usable alone; most depth where the story needs it | B and C wait for the WebGL renderer |
| 3. C everywhere | Most cinematic | Hidden troops, uneven distances, new rules for every sign, hardest to edit |
| 4. Full 3D with modelled towns and props | Could carry sieges | Nearest to the parked look; no video needs it now |

## Proposed stories

None is `ready`. Order: the bug, then the paint, then the data; B and C after the architecture is decided.

| Issue | What | Lane | Waits for |
|---|---|---|---|
| [#408](https://github.com/ChrisKre/hannibal-studio/issues/408) | Bug: high ground shows terraces | Map | Nothing |
| [#409](https://github.com/ChrisKre/hannibal-studio/issues/409) | Ground with depth, from above (A) | Map | Question 2 |
| [#410](https://github.com/ChrisKre/hannibal-studio/issues/410) | Finer heights for close stages | Map | Question 5 |
| [#411](https://github.com/ChrisKre/hannibal-studio/issues/411) | Mountains that stand up (B) | Map | Questions 1 and 3, Workshop 1, [#408](https://github.com/ChrisKre/hannibal-studio/issues/408) |
| [#412](https://github.com/ChrisKre/hannibal-studio/issues/412) | ~~A tilted camera for single shots (C)~~ | Scene | Dropped by the owner, 25 December |

Related and not repeated: a stage for any place ([#311](https://github.com/ChrisKre/hannibal-studio/issues/311)), close battle stages ([#263](https://github.com/ChrisKre/hannibal-studio/issues/263)), the Cannae stage ([#75](https://github.com/ChrisKre/hannibal-studio/issues/75)), zoom across stages ([#262](https://github.com/ChrisKre/hannibal-studio/issues/262)), light by the hour ([#146](https://github.com/ChrisKre/hannibal-studio/issues/146)), textures ([#175](https://github.com/ChrisKre/hannibal-studio/issues/175)).

## Questions for the owner

1. **Which look should the map get?** A only, or A and then B (recommended). C is out. Blocks every story but the bug and the data.
2. **May the ground's colours move** from today's brown evening towards green meadows, grey rock and white snow, as in the pictures? Recommended: yes. It changes a decided palette. Blocks the paint story.
3. **May mountains be exaggerated** in B and C, up to about 4.5 times on the campaign map and not at all close up, noted in "What no fact backs"? Recommended: yes. Blocks B and C.
4. ~~May a ridge hide troops in a tilted shot?~~ Falls away with look C.
5. **Should the credits name every national height source** in the video description, with one short line in the picture? Recommended: yes. Blocks the data story.
6. **What did you dislike about the close-ups of 8 December?** One sentence is enough. Blocks the props of #167 and #221, not the ground.

## Not done

Night, the light ladder, realm plates, roads, towns, water that moves, and the change from one stage to the next. No test on the owner's PC. Forest, rock texture and the snow line are invented; the Cannae plain uses today's river.
