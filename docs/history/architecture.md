# Architecture

How the project is built. What is planned is in [plan.md](plan.md).

## The whole in one picture

```
 pinned packages ──import──> data/source ──build──> data/build ──┐
 (coast, heights,            data/authored          (tiles, grid) │
  towns)                     lakes, passes                        │
                                                                  ▼
 content/*.json  <──save── hannibal serve --edit ──────────>  the page in the browser
 places, events,            (Rust, this computer only)         map, timeline, scenes, editor
 armies, routes, sources,                                         ▲
 facts, looks,   <──edit──  an assistant or a text editor         │ the same rules
 scripts, scenes                                                  │
        └─────────────>  ./studio  facts, claims, check, snap, film ──┘
                             ▲
 library/  whole documents ──┘
```

There are two separate halves. **The map** is slow to make and rarely changes. **The content** is small text files that change all the time. Editing content never rebuilds the map.

## Parts

| Part | Language | Job |
|---|---|---|
| `crates/core` | Rust | Hashes, seeded random numbers, the chunked file format |
| `crates/terrain` | Rust | Turns source data into the map |
| `crates/cli` | Rust | The `hannibal` command, the local server, the content store |
| `viewer/src` | TypeScript | The page |
| `viewer/src/model` | TypeScript | The rules for dates, entries and scenes. It uses nothing from the browser, so the command line can share it |
| `tools` | TypeScript, run by Node | The `./studio` command |
| `content` | JSON | Places, events, armies, routes, sources, facts, looks, scripts and scenes, one small file each |
| `library` | Text and originals | Whole documents, from which sources take their passages. `library/private` is not in git |
| `data/source` | Binary | The small extract every build starts from, with its origins in `provenance.json` |
| `data/authored` | JSON | Hand-written lakes, heights, check points and areas of full detail. Changing these rebuilds the map |
| `analysis` | Python | The script that makes the PROJ reference values used in tests, and the ones that drew the mock-ups |

`hannibal import` recreates `data/source` from three pinned, hash-checked PyPI packages. Builds never need the network for data.

There is no database, no account, and no outside service while it runs.

## Making the map

`hannibal build` runs these stages (`crates/terrain/src/pipeline.rs`):

1. **Shores** (`grid.rs`): project the coast and keep only the approved lakes.
2. **Rivers** (`reconnect.rs`): rejoin them where modern reservoirs were removed.
3. **Terrain** (`terrain.rs`, `erode.rs`): from 4 km cells down to 250 m, and 125 m in the detail areas. Simulated rivers carve the land between measured heights. [terrain.md](terrain.md) explains what is measured and what is calculated.
4. **Relief tiles** (`relief.rs`): 256-pixel PNGs that hold light, height and contours instead of colours.
5. **Vector tiles** (`vector.rs`): coast and rivers, simplified for each zoom level.
6. **Travel grid** (`travel.rs`): height, water, rivers and known valleys at 500 m, for finding and measuring marches.
7. **Report** (`report.rs`): measures the result. `docs/accuracy.md` is its output.

The manifest records a hash of all inputs and of the code. If it still matches, the build is skipped. The projection is a Lambert conformal conic, the same formula in Rust (`geo.rs`) and TypeScript (`projection.ts`), and both are tested against PROJ.

## Drawing

The page draws with Canvas 2D and needs no graphics card.

- **The sheets** (`render.ts`) are the map, and separately its names, painted a little larger than the window. Marches are drawn between the two, so that names stay readable. Painting can take a fifth of a second, so while the view moves the finished sheets are slid and stretched, and they are repainted when the movement stops.
- **The moving layer** is drawn fresh on top in every frame: armies (`draw/campaign.ts`) or a scene (`draw/scene.ts`).
- **A scene** is drawn layer by layer. Notes are in `draw/notes.ts`, emblems and standards in `draw/emblems.ts`. The armies of the campaign and the numbers on cards come from `model/campaign.ts`.
- **Film frames** (`film.ts`) are drawn another way, switched on by `film=on` in the address. The ground comes from sheets at fixed scales and spots, blended and placed at fractions of a pixel. Names are drawn in each frame, and their fading is worked out from the camera's width shortly before and after. So a frame needs no memory of earlier ones, and several browsers can share the work.
- **Styles** (`style.ts`) are plain data: colours, lettering, the usual army colours, the paint for trees and buildings. Looks in `content/looks` override them for troops. The relief tiles are coloured in the browser, so a new style needs no new map.
- **The address bar** holds the whole view. The same address gives the same pixels. `data-ready="true"` on the page means that nothing is still loading or moving, which is what tests and `snap` wait for.

`main.ts` ties this together: the view, time, pointer and keyboard.

## Content

Every entry is one JSON file in `content/`. [editing.md](editing.md) describes the kinds, [scenes.md](../scenes.md) the scene format.

- **Rules.** `model/schema.ts` lists the fields of each kind once. The forms in the editor and the checks on the command line both come from that list.
- **Scenes are functions of time.** `momentOf(scene, t)` gives the whole state at second `t` from the file alone. Nothing is accumulated from frame to frame, so any second can be drawn by itself, which films rely on.
- **Time bar** (`ui/tracks.ts`). It changes the same file as the forms. Ready-made camera moves (`model/moves.ts`) only write keyframes.
- **Facts** (`model/facts.ts`) hold the links between entries, the checks and the search. `model/claims.ts` follows a scene back to its facts. The editor and `./studio` use the same functions.
- **Scripts** (`model/script.ts`). Files count times from beats, and everything else works in plain seconds. `readScene` turns the one into the other for drawing and checks. `editScene` does so for every change in the editor, and writes back only the times that changed. `beatsOf` is the only place that decides how long a beat is, so a recording can replace the estimate there.
- **Library** (`tools/library.ts`). Documents lie outside `content`, because they are large and some may not be passed on. The page never reads them. `pdftotext` gives the place of every line, from which paragraphs are put together again.
- **Saving** (`store.ts` in the page, `store.rs` in the server). Each save names the version it started from. If the file has changed since, the save is refused and the page shows the newer version. The page looks for outside changes every two seconds.
- **Ways.** Marches are found and measured in Rust (`travel.rs`), and asked for through `/api/travel` by the page and `hannibal travel` by `./studio`. Whether a march is believable is judged in one place, `judgeMarch` in `model/content.ts`.
- **History.** The server keeps the last 50 versions of each file it overwrites, in `content/.history`.

## Films

`tools/film.ts` starts up to five browsers. Each draws blocks of neighbouring frames and hands the pixels to a small local server in the tool, which passes them to ffmpeg in order. The number of encoder threads is fixed, because it changes the file.

## Safety

The server listens on this computer only. It saves only when started with `--edit`, only requests that come from its own page, and only under the names of known folders. This is tested in `serve.rs` and `store.rs`.

Downloaded packages are checked against a pinned hash. One is a Python pickle, which could run code if opened normally; `import.rs` reads only its plain values.

## Reproducible results

The same inputs give the same map on any number of threads. These rules make it true:

- Use `libm` for sin, exp, pow and similar, never the methods on `f64`, which may differ between systems.
- Draw random numbers with `core::rng`, keyed by purpose, tick and entity, never from a shared sequence.
- Never let thread order reach a result: collect in index order, and do not sum floats across threads.
- Nothing in an output file may depend on the clock, the machine or the thread count. `hannibal verify` checks this.

## Tests

| What | Where | Covers |
|---|---|---|
| `cargo test --release` | beside the code, and `crates/terrain/tests` | Geometry, file formats, erosion, saving, and a piece of the Alps on 1, 4 and 6 threads |
| `npm test` | `tests/e2e` | The model rules, the timeline, scenes, the editor, and exact pixels. The editor tests work on a copy of the content |
| `make verify` | the whole map | Builds it again from scratch and compares checksums |

`make test` runs the first two.

## Where to change what

| To change | Look in |
|---|---|
| How an army or unit looks | `content/looks`, in the editor. No code |
| A colour or font of a map style | `viewer/src/style.ts` |
| An emblem to choose from | `viewer/src/draw/emblems.ts` and `EMBLEMS` in `viewer/src/model/content.ts` |
| How a tree or house looks | `viewer/src/draw/symbols.ts` |
| A shape units can have | `drawUnit` in `viewer/src/draw/scene.ts` |
| A field of an entry | `FIELDS` in `viewer/src/model/content.ts` |
| Something a scene can contain | `PARTS` and `checkScene` in `viewer/src/model/scene.ts`, then `draw/scene.ts`, then `docs/scenes.md` |
| How long a spoken beat takes | `spokenWords` and `beatsOf` in `viewer/src/model/script.ts` |
| How chapters are found in a document | `sectionsOf` in `tools/library.ts` |
| What makes a march easy or hard | `price` in `crates/terrain/src/travel.rs`, then `./studio route --all` |
| The shape of the land | `crates/terrain/src/terrain.rs`, tried out with `cargo run --release --example crop` |

## Known limits

- The viewer knows one map. Scene files already name theirs, but nothing chooses between maps yet.
- Terrain on a stage is the campaign map enlarged: 125 m cells at best.
- Map styles and the look of scenery live in code.
- Marches are possible ways over the land, not proven ones. See [routes.md](../routes.md).
