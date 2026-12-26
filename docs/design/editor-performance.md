# Design topic: a fast editor for the block style

**Status: open.** Workshop 1 of the owner's five workshops of December 2026, reworked on 26 December for the block style. **Decided** is the look: dark 3D ground from high above, troops as units of blocks ([decisions](../decisions.md), [square-formations](square-formations.md)). **Not decided** is how it is drawn; that is this page. Discussion: [#439](https://github.com/ChrisKre/hannibal-studio/issues/439). How the editor is used: [editor-usability](editor-usability.md).

**Measured on the owner's PC on 26 December:** it is fast enough, see [below](#will-it-work-on-the-owners-pc).

## The answer in short

1. **One renderer for editor, stills and film**, WebGL2 with three.js. The trial drew a real scene file with it, unchanged ([block-renderer-trial](block-renderer-trial.md)).
2. **The editor stays.** Its page, operations, journal, undo, lock and checks do not care how the picture is made. What changes is the picture, and what a unit offers.
3. **A unit is one thing.** The owner turns it, widens it and picks what it does. The blocks follow by a formula.
4. **The film is quick with the graphics card**, about 0.03 s for a 4K picture, and slow without it, about 5 s in the cloud. Whether the card may draw the film is the owner's decision.
5. **It also carries the campaign map and the adventure scenes**: both already run on the same library ([below](#the-campaign-map-and-the-adventure-scenes)). On the owner's PC the campaign map is smooth; the adventure scenes stutter because of how their test code is written. Both are extra work.
6. **No Rust.**

## Will it work on the owner's PC?

**Yes, for the scene that was tried.** The owner ran the trial page on 26 December (GeForce RTX 3080, 24 threads, screen 2560 × 1440, in the Claude app's browser, Chrome 156). `rhone-uebergang-nah`, drawn at 1920 × 1080, times in ms. "Slowest" is the slowest 5 %. The first two columns wait until the card is finished, the last two are what the screen shows; 6.9 ms is its full 144 pictures a second.

| Step | Drawing | Slowest | Shown every | Slowest |
|---|---|---|---|---|
| Playing | 3.1 | 13.2 | 6.9 | 7.0 |
| Scrubbing | 2.3 | 2.8 | 6.9 | 7.1 |
| Moving the map | 2.3 | 77.4 | 6.9 | 7.0 |
| **Zooming from close to the whole stage** | 17.4 | **432.7** | 7.0 | 14.0 |
| Changing the light | 2.0 | 3.0 | 6.9 | 7.0 |
| Dragging a unit | 2.4 | 2.9 | 6.9 | 7.8 |
| Playing with 60 more units (1,500 blocks) | 4.0 | 4.6 | 6.9 | 7.1 |

The shown pictures come second, on ground already seen. So the first look at a new spot stutters, the second does not. The trial workshop found the cause: the ground is cut into about 500 squares, and three.js measured the whole list of points once for each square when it first came into view. With the sizes given beforehand the first zoom's 60 steps took 137 ms instead of 5,481 ms in the cloud, with drawing switched off. The repair is not measured on the owner's PC.

| Film picture | Drawing | Slowest | Reading it out | Same bytes twice |
|---|---|---|---|---|
| 1920 × 1080, drawn 1.5 times larger | 4.5 | 8.4 | 4.1 | 4 of 4 |
| 3840 × 2160 | 7.5 | 22.8 | 21.0 | 4 of 4 |
| 3840 × 2160, drawn 1.5 times larger | 7.3 | 34.1 | 19.4 | 4 of 4 |

By the 4K numbers, 36,000 pictures (20 minutes) take about 17 minutes to draw and read out. Encoding comes on top and probably takes longer. These are few pictures each, so trust the sum of drawing and reading (27 to 29 ms) more than its two parts.

**Not measured:** this scene at 2560 × 1440 (the campaign map [was](#the-campaign-map-and-the-adventure-scenes)), several stages in one film, encoding, how long a card holds this for a whole film, the card's memory, and whether the bytes stay the same after a restart or a driver update. "Same bytes twice" was within one opened page.

## One renderer

| Step | What it does | Today | In the block style |
|---|---|---|---|
| Scene file | What happens, written by the agent, corrected by the owner | `content/scenes/` | The same. A unit also gets its front width and its kind of troops, and there are new actions |
| Moment | Where everything is at a second | `momentOf`, `src/scene/model.ts` | The same |
| **Drawing plan** | The list of what is drawn: blocks, boats, pieces, words | Mixed into the drawing | A pure function of its own, tested without a browser ([#434](https://github.com/ChrisKre/hannibal-studio/issues/434)) |
| **Drawing** | Ground, trees, units and shadows in one depth | Canvas 2D, `src/web/painted.ts` | WebGL2 ([#435](https://github.com/ChrisKre/hannibal-studio/issues/435)) |
| Flat layer above | Words, arrows, the editor's handles | Canvas 2D | Canvas 2D, placed by the height of the ground under it |

**Why one and not two:** the first version of this page proposed a fast picture for the editor and an exact one for the film. In the new look that would mean building ground, shadows, trees and blocks twice, and a test that watches the difference. With one renderer the still in the editor is the film's picture. A graphics card may still draw a few values differently from the processor.

**While it is built, both looks live side by side**, as `painted` and `fresco` do today. A scene moves over when it is ready, and the old drawing is taken out at the end ([#458](https://github.com/ChrisKre/hannibal-studio/issues/458)).

### The campaign map and the adventure scenes

The owner asked on 26 December whether the plan covers them. It did not. Two other workshops had drawn them as tests ([sieges and cities](sieges-and-cities.md); the adventure scenes in [pull request 448](https://github.com/ChrisKre/hannibal-studio/pull/448)), both with the same three.js version as the block trial. Both tests now run in one page. Without a graphics card, 1920 × 1080, drawn 1.25 times larger, two pictures each, the first with its start-up, in ms:

| Picture | Drawing | Kind of view |
|---|---|---|
| Campaign map, whole western Mediterranean, raised cities, up to 30,000 trees | 4,060 and 4,230 | From high above |
| The same map, zooming to Saguntum | 1,360 and 1,300 | From high above |
| Saguntum under siege, close | 1,180 and 1,540 | From high above |
| Rhône crossing in blocks, from the test minute | 2,140 and 1,170 | From high above |
| Council: face and tablet | 910 and 670 | Face and tablet are flat drawings |
| Elephants on the bank, on the raft, in the water | 660 to 900 | From the ground, with perspective |

The same second drawn twice in one page gave the same bytes in all eight kinds of picture (at 1280 × 720). Without a card the wide campaign map is the dearest picture. **With a card it is the other way round:**

The owner's PC on 26 December, in ms: 2560 × 1440, drawn 1.25 times larger, 90 pictures in the second pass; and 3840 × 2160 with drawing and reading out together.

| Picture | A picture every | Slowest 5 % | Slowest | 4K film picture | Same bytes, 3 times |
|---|---|---|---|---|---|
| Campaign map, wide | 7.0 | 7.1 | 27.6 | 43 | **no** |
| Zoom to Saguntum | 6.9 | 7.1 | 7.5 | 37 | yes |
| Saguntum under siege, close | 13.0 | 16.3 | 17.1 | 32 | yes |
| Rhône crossing in blocks | 21.0 | 39.8 | 49.6 | 60 | yes |
| Council: face and tablet | 59.8 | 82.7 | 98.8 | 269 | yes |
| Elephant refuses | 35.0 | 50.6 | 68.8 | 55 | yes |
| Elephants on the raft | 44.3 | 77.4 | 86.5 | 71 | yes |
| Elephants in the water | 36.2 | 52.9 | 61.7 | 71 | yes |

The goal is 95 % within 16.7 ms. **The campaign map reaches it, the adventure scenes do not.** What holds them up is not the graphics card but the test code, by a profile in the cloud:

- **Elephants:** the body of every animal is computed anew for every picture, about 35 ms with two or three animals. Built once and then only bent at the joints, most of that should fall away. Not tried.
- **Face:** hundreds of pen strokes are drawn in Canvas 2D for every picture. Drawn once and kept, only eyes and light would change. Not tried.
- **Rhône crossing:** the test code sends a picture to the card for every frame. The block trial drew its Rhône scene in 2 to 4 ms (1920 × 1080).

**One warning for the film:** the wide campaign map, drawn three times for the same second at 4K, did not give the same bytes each time on the owner's card. Without a card it did, also when tried again at 2560 × 1440. How large the difference is and where it comes from is not known.

**What the renderer needs for them, beyond the close Rhône crossing:**

| Need | For | State |
|---|---|---|
| A camera that a scene chooses: from high above or from the ground with perspective | Adventure scenes | Works in the test. The decision for the high camera is about maps |
| Figures and animals that move: men, elephants, raft | Adventure scenes | Works in the test, but stutters: the elephants are built anew for every picture |
| Tablet, choices, close-up face | Adventure scenes | Flat drawings; they fit the flat layer above the picture |
| City models | Campaign map | Eight work in the test |
| Trees chosen by zoom | Campaign map | Works, but the list is rebuilt for every picture of a zoom |
| Finer ground when the camera comes close | Campaign map | **Missing.** At Saguntum the campaign ground is blurred. The film has to change over to a close stage on the way down |
| Realms per year, borders of blocks, roads and trails, spotlight and fog | Campaign map | Chosen by the owner on 26 December ([#464](https://github.com/ChrisKre/hannibal-studio/issues/464)), drawn as a prototype in that workshop. Painted into the ground, or rows of repeated blocks |
| Up to 52,000 trees, about 520 villages, 36 towns, 60 ships | Campaign map | Chosen too. Villages and ships only when the camera is closer. **More than the trial page draws**, so its numbers will be too good for the finished map |
| Change from map to adventure scene | Both | A short fade or one camera move in the test |

The three tests still have three copies of light, ink lines and shadows. Step 2 has to build that part once, in a way that does not assume one camera or one stage. That is why the question belongs before the owner's yes and not after it.

**In the editor**, the campaign map works like any other scene. An adventure scene does not: there are no units to drag, but figures, clicks on the tablet and their times. How the owner corrects one is not designed; until then the agent changes it.

Measured with the private page [Map and adventure trial](https://claude.ai/artifact/FFarnn4aBDHSa9CMJSQ3Wu). It has fewer trees and none of the villages, towns and ships chosen since. Code and data are in the project's files, not in the repository.

### What a picture costs

The trial's drawing without a graphics card, 1920 × 1080, drawn 1.25 times larger, one browser, with one part switched off at a time (`scratch/editor-perf/block-parts.ts`), in ms:

| Second | Whole picture | No trees | No shadows | No ground | Units alone |
|---|---|---|---|---|---|
| 6, the cold open | 1,480 | 1,182 | 971 | 448 | 148 |
| 252 | 1,695 | 1,270 | 1,076 | 574 | 151 |
| 266 | 1,506 | 1,201 | 969 | 449 | 150 |
| 450, the rafts | 1,130 | 942 | 741 | 335 | 153 |

So the ground is what costs, and the blocks are cheap. The ground stands still for much of a film: the camera rests in 57 % of `rhone-uebergang-nah`, 79 % of `rhone-uebergang` and 59 % of `rhone-uebergang-karte`. Keeping it with its depth ([#432](https://github.com/ChrisKre/hannibal-studio/issues/432)) could make those pictures several times cheaper. For the whole film the gain is smaller, about half at best for the first scene, because pictures with a moving camera cost as much as before. Nothing of this is measured: moving water and the shadows of units still have to be drawn.

## What changes in the editor

| The owner does | Today | In the block style | Issue |
|---|---|---|---|
| Select | Clicks near the counter's point | Clicks anywhere on the unit, also on a slope or under trees | [#456](https://github.com/ChrisKre/hannibal-studio/issues/456) |
| Move, retime, lock, undo | Works | Works the same, one step for the whole unit | [#435](https://github.com/ChrisKre/hannibal-studio/issues/435) |
| Turn, make the front wider | Not there | Two handles; the blocks rearrange while pulling | [#456](https://github.com/ChrisKre/hannibal-studio/issues/456) |
| Say what it does | Asks the agent | Picks it from a list, moves it as a bar on the timeline | [#457](https://github.com/ChrisKre/hannibal-studio/issues/457) |
| Change the kind of troops | Replaces the element | The same; shape and way of moving follow | [#457](https://github.com/ChrisKre/hannibal-studio/issues/457) |
| Move a single block | | Not possible, on purpose | |
| Know that something is wrong | The point is checked | The whole area is checked: water, a narrow path, another unit | [#456](https://github.com/ChrisKre/hannibal-studio/issues/456) |

**In the whole workflow** nothing moves: the agent writes the scene file, the owner corrects it in the editor, the film draws the same file. The agent's stills get faster only with a graphics card; in the cloud a still takes seconds, as today.

## Plan

| Step | The owner can then … | Issues | Waits for |
|---|---|---|---|
| 0. Measure | know whether the PC is fast enough | [#438](https://github.com/ChrisKre/hannibal-studio/issues/438), [#372](https://github.com/ChrisKre/hannibal-studio/issues/372) | done on 26 December |
| 1. Repair what stays | trust Play, sound, undo and messages | [#384](https://github.com/ChrisKre/hannibal-studio/issues/384) to [#388](https://github.com/ChrisKre/hannibal-studio/issues/388), [#428](https://github.com/ChrisKre/hannibal-studio/issues/428), [#429](https://github.com/ChrisKre/hannibal-studio/issues/429) | the owner said yes on 26 December |
| 2. Draw | open the close Rhône crossing in the editor in the new look | [#434](https://github.com/ChrisKre/hannibal-studio/issues/434), [#435](https://github.com/ChrisKre/hannibal-studio/issues/435) | 0, and the owner's yes to one renderer |
| 3. Film | get that scene as a film | [#455](https://github.com/ChrisKre/hannibal-studio/issues/455) | 2 |
| 4. Handle units | set up and correct units | [#456](https://github.com/ChrisKre/hannibal-studio/issues/456), [#457](https://github.com/ChrisKre/hannibal-studio/issues/457) | 2, and the units in the scene file ([#303](https://github.com/ChrisKre/hannibal-studio/issues/303), [#304](https://github.com/ChrisKre/hannibal-studio/issues/304), Scene lane) |
| 5. Speed | make a film also without the card, if that is wanted | [#432](https://github.com/ChrisKre/hannibal-studio/issues/432) | 2, and the owner's answer on the card |
| 6. Campaign map | see the campaign map in the new look, with cities and realms, and zoom into a close stage | [#463](https://github.com/ChrisKre/hannibal-studio/issues/463) | 2 |
| 7. Adventure scenes | see and time a moment such as the elephants | stories follow in the adventure workshop ([#446](https://github.com/ChrisKre/hannibal-studio/issues/446)) | 2 and 3, and the owner's yes to how they are made |
| 8. All scenes | see every other scene in the new look | ground per stage: [#408](https://github.com/ChrisKre/hannibal-studio/issues/408), [#409](https://github.com/ChrisKre/hannibal-studio/issues/409), [#410](https://github.com/ChrisKre/hannibal-studio/issues/410) (Map lane) | 2 |
| 9. Clear out | have one look in the studio | [#458](https://github.com/ChrisKre/hannibal-studio/issues/458) | 6 to 8 |

Step 1 touches none of the drawing and can start at once. The layout ([#391](https://github.com/ChrisKre/hannibal-studio/issues/391)) can be built beside step 2.

**What falls away:** [#430](https://github.com/ChrisKre/hannibal-studio/issues/430), [#431](https://github.com/ChrisKre/hannibal-studio/issues/431), [#433](https://github.com/ChrisKre/hannibal-studio/issues/433) and [#436](https://github.com/ChrisKre/hannibal-studio/issues/436) speed up the old drawing; they are closed as not planned. [#426](https://github.com/ChrisKre/hannibal-studio/issues/426) and [#427](https://github.com/ChrisKre/hannibal-studio/issues/427) help only while the painted look is still used. They are small, so they stay open: worth doing if a painted film is made before step 3.

**What gets harder than before:**

- **Ground for each stage** has to be made: heights in 16 bits, trees, the river's banks and flow. Only one stage has it.
- **The campaign map** needs finer ground when the camera comes close, and gets much more on it than the trial had.
- **Adventure scenes** need figures, a second kind of camera and the tablet. Every new commander needs a drawn face.
- **Memory and loading** of several stages in one film are not measured.
- **three.js is a new package**, with a fixed version, because another version may change the film's bytes.

## Draft decision, for the owner to accept or change

Not in [decisions.md](../decisions.md). Asked on 26 December, with the PC's numbers. Proposed text:

> | **One renderer draws the editor, the stills and the film** (WebGL2 with three.js, fixed version). The painted and fresco drawing go once every scene has moved. | The block style needs ground, trees and shadows in one depth; two drawings would mean building it twice |
> | **No Rust for now.** The campaign build is over the 5 minute limit, but its time is reading files, which threads in TypeScript cure | Measured 25 December 2026 (`docs/design/editor-performance.md`) |

Separate, because it changes a decision of 5 December: whether the graphics card may draw the film. Recommended since the second measurement: decide it with the first film (step 3), not now. Before the film moves to the card, two things have to be shown on the owner's PC: that the film command's own Chrome, which has no window, can use the card at all (only the Claude app's browser was tried), and that the same second gives the same bytes, every time and after a restart. The wide campaign map already failed this once.

## Questions for the owner

1. **One renderer for everything?** Recommended: yes. It holds up steps 2 to 9.
2. **May the graphics card draw the film?** Recommended: decide at step 3, with a test film. The rule of 5 December (card off) stands until then. The editor uses the card in any case.
3. ~~May step 1, the repairs, start?~~ **Yes** (owner, 26 December). #428 and #429 are repaired in this page's pull request, #384 to #388 in the usability workshop's.

---

# What was measured on the painted look, 25 December 2026

Kept because the causes of the freezes and the verdict on Rust still hold. The numbers come from a cloud computer with 4 cores and no graphics card. The painted look was never measured on the owner's PC.

### Where a frame's time goes

Today's drawing with the film's settings, 1920 × 1080, one frame, in milliseconds. Full table: `run.ts layers`.

| Part | `rhone-uebergang` (close) | `rhone-uebergang-karte` (campaign) | Where |
|---|---|---|---|
| Rivers | 96 to 116 | 54 to 85 | Two pictures of full size, one blurred: `src/web/painted.ts:771`, `:790` |
| Land tiles | 50 to 75 | 1 to 30 | `src/web/land.ts` |
| Ground, with coast on the campaign map | 21 to 31 | 114 to 138 | A new full-size picture with a blur per frame: `src/web/painted.ts:1035` |
| Realms | 1 | 123 to 257 | A picture per area and frame: `src/web/painted.ts:1255` to `:1330` |
| Light, woods, paper and the rest | 50 to 80 | 25 to 35 | |
| **Whole ground** | **227 to 294** | **229 to 477** | |
| **Marks and words** | **up to 580** | **about 2** | `src/web/frame.ts:71` |
| **Whole frame** | **241 to 840** | **230 to 555** | |

What the marks cost was looked at with single effects switched off (27 marks, "drueben"):

| | ms |
|---|---|
| All marks and words as today | 640 |
| Without the soft shadow under counters | 456 |
| Without the blur under boats, horses and elephants | 3 |

Keeping the counters as ready pictures was tried too. It saves little next to that, so it is not proposed.

Other things that cost a whole picture now and then: the light change draws the ground twice into a new full-size picture (`src/web/frame.ts:206`), and the realms' fade makes another one (`src/web/painted.ts:975`).

**How often the map stands still**, counted at 30 frames a second over what each scene shows in the film (`scratch/editor-perf/still.ts`):

| Scene | Seconds shown | Ground stands still |
|---|---|---|
| `rhone-uebergang` | 225 | 76 % |
| `rhone-uebergang-nah` | 102 | 56 % |
| `rhone-uebergang-karte` | 137 | 56 % |

#### The real editor in the cloud

`run.ts editor`, canvas 1891 × 1064, no graphics card. Time from one picture to the next, median and slowest 5 %, in ms.

| Step | `rhone-uebergang` | `rhone-uebergang-karte` |
|---|---|---|
| Opened (map saved before) | 3.6 s | 3.1 s |
| All tiles in | 128 s | 89 s |
| Move the map, new spot | 333 / 417 | 267 / 367 |
| Zoom | 17 / 450 | 267 / 417 |
| Scrub, first time | 783 / 1,533 | 333 / 483, worst 1,783 |
| Scrub, again | 867 / 1,400 | 400 / 533 |
| Play | 817 / 1,600 | 467 / 500 |
| Light change | 750 / 1,233 | |
| Realms growing | | 467 / 467 |
| Memory of Chrome | about 4.3 GB (drawing process, read once) | 1.6 GB, later 3.1 GB |

### Why it freezes and glitches

Confirmed with small tests (`scratch/editor-perf/causes.ts`) or by the numbers above:

| What the owner sees | Cause | Issue |
|---|---|---|
| Crowded moments stutter | The blur per boat and animal | [#426](https://github.com/ChrisKre/hannibal-studio/issues/426) |
| At some point everything gets slow and stays slow | One failed tile switches the workers off for good; the longest freeze went from 0.2 to 1.5 s | [#427](https://github.com/ChrisKre/hannibal-studio/issues/427) |
| The picture jumps back while playing | The sound starts late, at the second where Play was pressed; it jumped 27.6 s | [#428](https://github.com/ChrisKre/hannibal-studio/issues/428) |
| After an edit nothing answers for a moment | The checks hold the server: 1.3 s instead of 5 ms | [#429](https://github.com/ChrisKre/hannibal-studio/issues/429) |
| Slower the longer it is open | Map tiles are never let go | [#430](https://github.com/ChrisKre/hannibal-studio/issues/430) |
| The campaign map freezes the first time | Realms are painted in the page: worst 1.8 s, second time 0.6 s (that it is the realms is read from the code) | [#431](https://github.com/ChrisKre/hannibal-studio/issues/431) |

#426 to #429 are open; #430 and #431 were closed when the look changed.

Seen in the code, not confirmed, so no issue yet:

- The timeline reads its layout in every frame (`src/web/timeline.ts:197`), which can force the browser to lay out the page again.
- The canvas gets a new size only when the window does (`src/web/editor.ts`, `resize`), not when the panels around it change. It was right in the cloud run.
- If the graphics card resets, nothing draws the canvas again.
- A map file that failed to load is remembered as failed until the page is reloaded (`once` and `stage`, `src/web/paint-store.ts`).

The camera that comes loose while playing belongs to Workshop 2 ([#384](https://github.com/ChrisKre/hannibal-studio/issues/384)).

### Would Rust be faster?

| Work | TypeScript | Rust as WebAssembly | Rust, native | Shader |
|---|---|---|---|---|
| One land tile, 512 × 512 | 690 to 720 ms | 594 to 768, tuned 287 to 442 | 227 to 247, tuned | 45 ms, on a software graphics card |
| Drawing a frame | Nearly all of it is the browser's own drawing (Skia, written in C++) | no gain | only with a renderer of our own | see the options |
| Reading a height file | 791 ms, on four threads 273 | not tried | not tried | |

The WebAssembly tiles were the same bytes as today's. The shader's tiles differ by 1 to 2 of 255 steps on average.

[decisions.md](../decisions.md) allows Rust when building the terrain takes over 5 minutes. **Taken word for word, that limit is met:** the campaign stage took 309 s here, and 381 s in its record. But 366 of those 381 s went into reading height files one after the other. Four threads in TypeScript are the cheaper cure ([#437](https://github.com/ChrisKre/hannibal-studio/issues/437)). Routing was not measured, and there is no simulation. **Verdict: no Rust now.** In the block style the same holds: the picture is drawn by the graphics card, and map tiles are no longer painted.

### The prototype

`scratch/editor-perf/gl.ts` draws the ground of `rhone-uebergang` with WebGL2 from the same painted sheets: land, rivers, woods, light, moods, paper. Marks and words are drawn by the studio's own `frame.ts` on a clear canvas above. Missing: realms, coast, path, snow and the relief mood.

![Today's picture left, the prototype right, at "die-insel" and "drueben"](editor-performance/prototype-beside-today.jpg)

*Left today's drawing, right the prototype.*

- **It looks the same.** Over 14 moments, 1280 × 720: mean colour difference 0.87 to 1.07 (ΔE, CIE76; about 2 is where an eye begins to notice), 99 % of pixels under 3.75, at most 0.6 % over 5.
- **The page hardly works:** 0.2 to 0.5 ms a frame for the ground, 0.1 to 0.8 ms for the marks. The rest is the graphics card's.
- **Without a graphics card it is not much faster than a repaired Canvas 2D:** about 150 ms a frame at 1280 × 720 and 315 ms at 1920 × 1080, where Canvas 2D without the blur takes 250 to 280 ms and draws more layers.
- **The same bytes in two runs**, 14 of 14 pictures, on Chrome's software renderer. Workshop 4 found the same with its own prototype.
- **Memory:** 330 textures, 1.5 GB with all tiles of the scene. It must let old ones go.

### Options that were compared

Canvas 2D with repairs, Canvas 2D in a worker, WebGL2 for the ground only, WebGPU, one WebGL renderer for everything, and a smaller picture while moving. For the painted look the first was recommended, then WebGL2 for the ground. The block style leaves only WebGL2 or WebGPU, because Canvas 2D has no depth. WebGPU was not measured; it runs on fewer computers, and nothing here needs what it adds.

### How to repeat the measurements

Throw-away code in `scratch/editor-perf/` (removed on 26 December, in git at `fefc4a6`); `node scratch/editor-perf/all.ts` runs everything in about 15 to 20 minutes and writes to `renders/editor-perf/` (not in git). The clean rule: measure with nothing else running, because the times swing by a quarter otherwise. For the block style: `scratch/editor-perf/block-parts.ts` (needs the trial's baked ground, see `scratch/block-trial/README.md`). Median of 2 frames per layer without a card and 12 with one.
