# Design topic: a faster editor

**Status: open.** Workshop 1 of the owner's five workshops of December 2026. Nothing here is decided. It becomes a rule only when the owner says so and it is written into [decisions.md](../decisions.md). Discussion: [#439](https://github.com/ChrisKre/hannibal-studio/issues/439). How the editor is used: [editor-usability](https://github.com/ChrisKre/hannibal-studio/pull/404) (Workshop 2). How the map could get depth: [map-depth](map-depth.md), discussion [#407](https://github.com/ChrisKre/hannibal-studio/issues/407) (Workshop 4).

**What is not measured: the owner's PC.** It never ran there, and the trial of the new look measures there instead. Every number below comes from a cloud computer with 4 cores and **no graphics card**. That is how films are drawn, so the numbers say much about the film. They say little about how the editor feels on a PC with an RTX 3080. The tool for it is ready (`node scratch/editor-perf/all.ts`), and [#372](https://github.com/ChrisKre/hannibal-studio/issues/372) stays open until it has run there.

## Update, 26 December 2026: the look changed, and with it the recommendation

The owner set a new look: dark 3D ground from high above, troops as units of blocks ([PR 445](https://github.com/ChrisKre/hannibal-studio/pull/445)). Canvas 2D cannot draw it. So:

- **One WebGL renderer for editor and film (option E) comes first**, as the trial [#438](https://github.com/ChrisKre/hannibal-studio/issues/438). The owner started it on 26 December, on the close Rhône crossing. The thread "Explore a map with more depth" builds it and measures it on the owner's PC.
- **Worth repairing now**, because it stays true under any look or is one line: [#426](https://github.com/ChrisKre/hannibal-studio/issues/426), [#427](https://github.com/ChrisKre/hannibal-studio/issues/427), [#428](https://github.com/ChrisKre/hannibal-studio/issues/428), [#429](https://github.com/ChrisKre/hannibal-studio/issues/429).
- **On hold until the trial is judged**, because it only speeds up the drawing that is to be replaced: [#430](https://github.com/ChrisKre/hannibal-studio/issues/430), [#431](https://github.com/ChrisKre/hannibal-studio/issues/431), [#432](https://github.com/ChrisKre/hannibal-studio/issues/432), [#433](https://github.com/ChrisKre/hannibal-studio/issues/433), [#435](https://github.com/ChrisKre/hannibal-studio/issues/435), [#436](https://github.com/ChrisKre/hannibal-studio/issues/436). [#434](https://github.com/ChrisKre/hannibal-studio/issues/434) keeps its idea (one plan for editor and film), but not two drawings.
- **The film's rule is open again.** "Rendered with the graphics card off" is decided; whether the new look is fast enough that way is what the trial measures.
- **What stays:** the measurements, the causes of the freezes, and no Rust.

The rest of the page is as written on 25 December, for the painted look.

## The problem

The owner finds the editor too slow to work with and sees it freeze and glitch. [PR 374](https://github.com/ChrisKre/hannibal-studio/pull/374) made opening and editing fast. Moving the map, scrubbing and playing are the rest. On the owner's screen (144 Hz) a frame may take 6.9 ms; at 60 frames a second it may take 16.7 ms.

## The answer in short

1. **One blur is to blame for most of a crowded frame.** Every boat, horse and elephant blurs the whole picture for its small shadow. Clipped to its own box, a frame takes 260 ms instead of 820 ms, and the picture is the same but for 63 of 8.3 million colour values. The film gains as much as the editor: at 3840 × 2160 the same moment goes from 3.8 to 1.05 s ([#426](https://github.com/ChrisKre/hannibal-studio/issues/426)).
2. **For three quarters of the wide Rhône scene the map stands still**, and yet it is drawn anew for each frame. A kept picture takes 2 ms ([#432](https://github.com/ChrisKre/hannibal-studio/issues/432)).
3. **For moving, zooming and changing light: WebGL2 for the ground, Canvas 2D on top for marks and words.** The prototype looks like today's picture, and costs the page 0.3 to 0.5 ms a frame ([#435](https://github.com/ChrisKre/hannibal-studio/issues/435)).
4. **No Rust.** A frame's time is spent in the browser's own drawing, which Rust does not touch.

## Where a frame's time goes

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

### The real editor in the cloud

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

### The owner's PC

Not measured yet. To be filled in with the same steps at 2560 × 1440 and 1920 × 1080, with a graphics card, the slowest frames and the memory of the card.

## Why it freezes and glitches

Confirmed with small tests (`scratch/editor-perf/causes.ts`) or by the numbers above:

| What the owner sees | Cause | Issue |
|---|---|---|
| Crowded moments stutter | The blur per boat and animal | [#426](https://github.com/ChrisKre/hannibal-studio/issues/426) |
| At some point everything gets slow and stays slow | One failed tile switches the workers off for good; the longest freeze went from 0.2 to 1.5 s | [#427](https://github.com/ChrisKre/hannibal-studio/issues/427) |
| The picture jumps back while playing | The sound starts late, at the second where Play was pressed; it jumped 27.6 s | [#428](https://github.com/ChrisKre/hannibal-studio/issues/428) |
| After an edit nothing answers for a moment | The checks hold the server: 1.3 s instead of 5 ms | [#429](https://github.com/ChrisKre/hannibal-studio/issues/429) |
| Slower the longer it is open | Map tiles are never let go | [#430](https://github.com/ChrisKre/hannibal-studio/issues/430) |
| The campaign map freezes the first time | Realms are painted in the page: worst 1.8 s, second time 0.6 s (that it is the realms is read from the code) | [#431](https://github.com/ChrisKre/hannibal-studio/issues/431) |

Seen in the code, not confirmed, so no issue yet:

- The timeline reads its layout in every frame (`src/web/timeline.ts:197`), which can force the browser to lay out the page again.
- The canvas gets a new size only when the window does (`src/web/editor.ts`, `resize`), not when the panels around it change. It was right in the cloud run.
- If the graphics card resets, nothing draws the canvas again.
- A map file that failed to load is remembered as failed until the page is reloaded (`once` and `stage`, `src/web/paint-store.ts`).

The camera that comes loose while playing belongs to Workshop 2 ([#384](https://github.com/ChrisKre/hannibal-studio/issues/384)).

## Would Rust be faster?

| Work | TypeScript | Rust as WebAssembly | Rust, native | Shader |
|---|---|---|---|---|
| One land tile, 512 × 512 | 690 to 720 ms | 594 to 768, tuned 287 to 442 | 227 to 247, tuned | 45 ms, on a software graphics card |
| Drawing a frame | Nearly all of it is the browser's own drawing (Skia, written in C++) | no gain | only with a renderer of our own | see the options |
| Reading a height file | 791 ms, on four threads 273 | not tried | not tried | |

The WebAssembly tiles were the same bytes as today's. The shader's tiles differ by 1 to 2 of 255 steps on average.

[decisions.md](../decisions.md) allows Rust when building the terrain takes over 5 minutes. **Taken word for word, that limit is met:** the campaign stage took 309 s here, and 381 s in its record. But 366 of those 381 s went into reading height files one after the other. Four threads in TypeScript are the cheaper cure ([#437](https://github.com/ChrisKre/hannibal-studio/issues/437)). Routing was not measured, and there is no simulation. **Verdict: no Rust now.**

## The prototype

`scratch/editor-perf/gl.ts` draws the ground of `rhone-uebergang` with WebGL2 from the same painted sheets: land, rivers, woods, light, moods, paper. Marks and words are drawn by the studio's own `frame.ts` on a clear canvas above. Missing: realms, coast, path, snow and the relief mood.

![Today's picture left, the prototype right, at "die-insel" and "drueben"](editor-performance/prototype-beside-today.jpg)

*Left today's drawing, right the prototype.*

- **It looks the same.** Over 14 moments, 1280 × 720: mean colour difference 0.87 to 1.07 (ΔE, CIE76; about 2 is where an eye begins to notice), 99 % of pixels under 3.75, at most 0.6 % over 5.
- **The page hardly works:** 0.2 to 0.5 ms a frame for the ground, 0.1 to 0.8 ms for the marks. The rest is the graphics card's.
- **Without a graphics card it is not much faster than a repaired Canvas 2D:** about 150 ms a frame at 1280 × 720 and 315 ms at 1920 × 1080, where Canvas 2D without the blur takes 250 to 280 ms and draws more layers.
- **The same bytes in two runs**, 14 of 14 pictures, on Chrome's software renderer. Workshop 4 found the same with its own prototype.
- **Memory:** 330 textures, 1.5 GB with all tiles of the scene. It must let old ones go.

## Options

| | What it gives | What it costs |
|---|---|---|
| **A. Canvas 2D, repaired** ([#426](https://github.com/ChrisKre/hannibal-studio/issues/426), [#432](https://github.com/ChrisKre/hannibal-studio/issues/432), [#433](https://github.com/ChrisKre/hannibal-studio/issues/433)) | Three times faster crowded frames; a map that stands still costs almost nothing. The film gains too. One renderer | Moving, zooming and light changes still draw the whole ground: about 250 ms without a card, unknown with one |
| **B. Canvas 2D in a worker** (OffscreenCanvas) | Buttons and timeline stay quick while the map is drawn | No frame gets faster. Clicks and tiles must be sent to and fro. Not measured, judged from how it works |
| **C. WebGL2 for the ground, Canvas 2D above** | Moving, zooming, light and fades cost almost nothing on the page. Carries the raised mountains (look B) of [#407](https://github.com/ChrisKre/hannibal-studio/issues/407) | Two drawings of the ground to keep alike, a picture test, a fallback without a card. The editor's picture is near the film's, not equal |
| **D. WebGPU** | The same as C, with better tools for heavy computing | Same costs as C, fewer computers, nothing here needs its extras. Not measured |
| **E. One WebGL renderer for editor and film**, the film in software | A look is built once, also with depth | The film's look moves by about 1 ΔE; in software it was slower than a repaired Canvas 2D (315 against about 260 ms at 1920 × 1080); the film then hangs on Chrome's software renderer ([#438](https://github.com/ChrisKre/hannibal-studio/issues/438)) |
| **F. A smaller picture while moving** | Quick to build: a quarter of the pixels | Blurred while moving. Good as the fallback for A and C |

On the owner's PC the editor is drawn by the graphics card already today, and the film is not. So "same pixels" in [scene-editor](scene-editor.md) is probably not true there even now. `run.ts compare` measures it.

## Recommendation

**A first, then C, with E as a trial.**

1. **Repairs** (#426 to #431): small, and they help the film at once.
2. **A kept ground** (#432) and **cheaper rivers and coasts** (#433).
3. **One drawing plan** (#434): the scene file, then what a second shows (`momentOf`, shared already), then a list of layers with their numbers. Two drawings read that list. Marks and words stay one drawing for both.
4. **WebGL2 in the editor** (#435), then tiles by shader (#436).
5. **Trial E** (#438) before anything with depth is built. Two open wishes cannot be drawn in Canvas 2D: mountains that stand up (look B of #407), and troops as small formations that hide between trees and behind stones ([#442](https://github.com/ChrisKre/hannibal-studio/issues/442)). For the second, men, trees and ground must share one depth, so **the troops would move into WebGL too**, and only words stay in Canvas 2D above. The film needs the same picture, so if the owner picks either, E is worth more than two renderers and #438 comes before #435.

The tilted camera (look C) is out: the owner chose a view from high above on 25 December. That makes C and E simpler, because picking, dragging, labels and the choice of tiles stay as they are.

If the PC numbers after step 2 already keep 95 % of frames under 16.7 ms while moving and zooming, step 4 is needed only for the map with depth.

### What replaces "the same bytes"

- **Film and stills:** nothing changes. The same scene gives the same bytes on the same setup.
- **Editor against film:** a picture test on at least 14 fixed moments. Proposed budget, a little wider than the prototype needed: mean ΔE at most 1.5, 99 % of pixels at most 5, at most 1 % of pixels above 5. It runs on the software renderer, so it needs no graphics card and gives the same result every time. A different graphics card can still draw a little differently; that is not tested.
- **Where things stand:** marks and words come from the same code with the same numbers, so a counter stands on the same pixel in both. Troops drawn in WebGL would lose that and need the picture test too.

### In the whole workflow

The agent writes the scene file, the owner corrects it in the editor, the film draws the same file. Nothing of that changes. The rule for the owner: **the editor is for place, timing and words. For the last look at colour there is the still**, which is drawn as the film is. A button for it is there already; it should show the still in the editor beside the live picture.

## Draft decision, for the owner to accept or change

Not in [decisions.md](../decisions.md). Proposed text:

> | **The editor draws the map with the graphics card (WebGL2); stills and films stay with the exact drawing on the processor.** Both follow one drawing plan. The editor may differ from the film within a picture budget (mean ΔE 1.5, 99 % of pixels within 5), which a test keeps. The still in the editor is the film's own picture. Replaces "same pixels" of the scene editor | Moving, zooming and playing without waiting. Byte-identical films stay |
> | **No Rust for now.** The campaign build is over the 5 minute limit, but its time is reading files, which threads in TypeScript cure | Measured 25 December 2026 (`docs/design/editor-performance.md`) |

## Stories

None is labelled `ready`; only the owner does that. In this order: [#426](https://github.com/ChrisKre/hannibal-studio/issues/426), [#427](https://github.com/ChrisKre/hannibal-studio/issues/427), [#428](https://github.com/ChrisKre/hannibal-studio/issues/428), [#429](https://github.com/ChrisKre/hannibal-studio/issues/429), [#432](https://github.com/ChrisKre/hannibal-studio/issues/432), [#433](https://github.com/ChrisKre/hannibal-studio/issues/433), [#430](https://github.com/ChrisKre/hannibal-studio/issues/430), [#431](https://github.com/ChrisKre/hannibal-studio/issues/431), [#434](https://github.com/ChrisKre/hannibal-studio/issues/434), [#435](https://github.com/ChrisKre/hannibal-studio/issues/435), [#436](https://github.com/ChrisKre/hannibal-studio/issues/436). Beside them: [#437](https://github.com/ChrisKre/hannibal-studio/issues/437), [#438](https://github.com/ChrisKre/hannibal-studio/issues/438).

Already there, and touched by this:

- [#246](https://github.com/ChrisKre/hannibal-studio/issues/246): the epic these stories belong to.
- [#372](https://github.com/ChrisKre/hannibal-studio/issues/372): the measuring on the PC. This page answers it once the PC table is filled.
- [#262](https://github.com/ChrisKre/hannibal-studio/issues/262), [#311](https://github.com/ChrisKre/hannibal-studio/issues/311), [#263](https://github.com/ChrisKre/hannibal-studio/issues/263): more stages in one scene mean more tiles, so #430 comes first.
- [#146](https://github.com/ChrisKre/hannibal-studio/issues/146): light that follows the hour changes the ground in every frame, so a kept ground no longer helps there and WebGL2 does.
- [#175](https://github.com/ChrisKre/hannibal-studio/issues/175): textures on marks are not affected, because marks stay in Canvas 2D.
- [#411](https://github.com/ChrisKre/hannibal-studio/issues/411), [#442](https://github.com/ChrisKre/hannibal-studio/issues/442) with [#303](https://github.com/ChrisKre/hannibal-studio/issues/303): raised mountains and troops as formations need C or E. [#412](https://github.com/ChrisKre/hannibal-studio/issues/412), the tilted camera, is dropped.

## Questions for the owner

1. **May the four repairs start** ([#426](https://github.com/ChrisKre/hannibal-studio/issues/426) to [#429](https://github.com/ChrisKre/hannibal-studio/issues/429))? Recommended: yes. #426 changes the hash of every film by a few colour values nobody sees.
2. **Should editor and film share one renderer?** Recommended: yes, if the trial [#438](https://github.com/ChrisKre/hannibal-studio/issues/438) is fast enough and gives the same bytes twice. To be asked with the trial's numbers. It would replace the draft decision above, which was written for two drawings.

The two questions about a picture budget and a near-equal editor picture fall away if there is one renderer.

## How to repeat the measurements

Throw-away code in `scratch/editor-perf/`; `node scratch/editor-perf/all.ts` runs everything in about 15 to 20 minutes and writes to `renders/editor-perf/` (not in git). The clean rule: measure with nothing else running, because the times swing by a quarter otherwise. Median of 2 frames per layer without a card and 12 with one.
