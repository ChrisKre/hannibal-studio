# Handover

Rewritten at the end of every step. Last: 6 Dec 2026, at the end of step 1.6 (scene and preview, gate G4 approved).

## Where things stand

Steps 1.1, 1.2, 1.2b and **1.3 are done and approved** by the owner (5 Dec). Tone: **dramatic, with a few explaining lines** ([decisions](decisions.md)). The owner took **draft A as written** and kept B and C. **Step 1.4 (fact checker) is done and approved** (6 Dec), with the owner's two rewordings of script A (5 Dec; reviewed again: 10 supported, 1 partly). **Step 1.5 (map) is done and approved** (5 Dec): the owner took all four recommendations below and the reader without a package ([decisions](decisions.md)). **Step 1.6 (scene and preview) is done and approved** (6 Dec, gate G4): `content/scenes/alpen-30s-a.json`, `npm run scene`, `npm run preview`. Gates G1 to G4 are closed on GitHub. Next: 1.7 (the film, Export lane). See [plan.md](plan.md).

**Exists:**
- The harness: `npm run check | status | compare | packet | verdict | script-packet | review | sources | library | map | sign`, `npm test` (27 tests), Claude Code hooks, git pre-commit, GitHub Actions. Labels `routine` and `contradiction`.
- Library: seven free documents, 39 source entries. **33 facts**, all verified, none `checked`. Script A approved (`content/scripts/alpen-30s-a.json`), reworded at the owner's request (5 Dec), reviewed again: 10 sentences supported, 1 partly, 0 unsupported.
- Agents `fact-verifier` and `fact-checker`, the `research` skill, the routines ([routines.md](routines.md)): Verify daily 06:00 Berlin (https://claude.ai/code/routines/trig_013VJdBtxPSvNdaUq3MDka52), Grow Mondays 03:00 (https://claude.ai/code/routines/trig_01KN4QGgLaP7najBYyXQeLcK).
- **The map** ([map.md](map.md)): `src/map/` (provenance, GeoTIFF reader, projection, hydrology, build, stills), `src/web/` (fresco palette and plaster, the still page), `data/provenance.json`, `data/map/alps.json` (choices) and `alps.build.json` (results). Raw tiles in `data/cache/dem`, built stage in `data/cache/map/alps`, both rebuildable (`npm run map -- fetch`, `build`).

**Git:** steps 1.3 to 1.6 are on `main` (pull requests #40 to #45). Stacked pull requests merged into their base branches, not `main`, once: delete the base or retarget to `main` before merging the next. `a.md` (empty, untracked, origin unknown) is left alone.

## Step 1.5: the map

**Stills for the owner** (1920 × 1080, layout 720 units on the short side, Chrome headless, GPU off):
- `renders/map/alps/overview.png`: the whole stage with notes for the owner (the derived saddle, the frames of the two close shots, lakes in magenta, 10 km bar). **This is the extent proposal.**
- `renders/map/alps/stage.png`: the same without notes, as the film would show it.
- `renders/map/alps/ascent.png`: about 26 km across, north-west of the pass: the Arc valley, the climb, the Mont-Cenis reservoir as level ground.
- `renders/map/alps/pass.png`: about 12 km across, centred on the derived saddle (marked).

Draw them again with `npm run map -- stills`.

**Measured:** heights (Copernicus GLO-30, a surface model with forests and buildings), the water body mask. **Derived:** rivers, the saddle, light. **Chosen** (all in `data/map/alps.json` with reasons): the extent, the projection, the cell sizes, the river threshold, the plain rule, the light, lakes as ground. **Unverified:** GLO-30's heights were not compared with any reference heights here; the river lines are today's drainage, not 218 BC's.

**Results:**
- Extent: 90 × 50.6 km (16:9), transverse Mercator on WGS 84 centred at 7.2 E, 45.12 N; about 70 m per layout unit for the whole stage. West: the Arc valley (where the ascent starts on this theory). Middle: the saddle and the valley of Susa. East: the plain of the Po, with today's Turin at its edge.
- Saddle: **2477.8 m at 6.92334 E, 45.16789 N**, 35 m from the search start. Search start: OpenStreetMap node 1409452160 v11, "Col Clapier / Colle Clapier", recorded with hash and licence. Its `ele` tag says 2482 m (4 m apart). Not quite held out: my first rule (the most pronounced saddle within 1.5 km) picked a ridge notch at 2871 m on the edge of the search disk, and I changed the rule to "nearest saddle whose sides both fall 50 m within 3 km" after seeing that. The change was made because of position, not height, but I had seen the comparison by then.
- Rivers: 78 lines, at least 20 km² of land above them (5 km² is a side valley's stream; 20 km² keeps the stage legible). 91 % of the water mask's river pixels lie within about 100 m of a drawn river. The mask is not independent of the heights (rivers were edited to flow), so this checks the tracing, not the ground.
- 27 lakes in the water body mask on the stage, the largest the Mont-Cenis reservoir (6.0 km², 1959 m). All painted as level ground; no river drawn across them.
- Build: 38 s (budget for Rust: 5 min). Two real builds gave identical output hashes; two renders gave identical PNG bytes.

**Dependency decision (recommendation): no package.** A reader on `node:zlib` (180 lines) returned the same bytes as `geotiff` 3.0.5 on three real files (two height tiles, one mask), and was faster: 0.76 s against 1.17 s for a height tile, 0.07 s against 0.32 s for a mask. `geotiff` brings eight more packages, and its `getOrigin()` gives the tie point without the half-pixel shift GLO-30's PixelIsPoint needs. Measured in a scratch folder; nothing was installed in the repository.

**Attribution** (copied from the licence PDF in the tile folder, Article 6 b and c; in `data/provenance.json`): "produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved", and the liability sentence for the video description. The stills carry the first line. OpenStreetMap: nothing visible comes from it; its credit wording for a video is not yet settled (see provenance notes).

## Choices the owner took (all as recommended)

1. **Extent** as in `overview.png`. Recommended. Alternative: narrower (60 km, closer on the pass, the plain only as a strip on the right edge).
2. **Lakes and reservoirs painted as level ground**, never water. Recommended, because the ground under the Mont-Cenis reservoir is unknown. Cost: natural lakes (Avigliana) lose their water too. Painting one as water would need a source that it existed then.
3. **River threshold 20 km²**, and on the plain only rivers of 250 km² or more. Recommended. Alternative for the film: no rivers on the plain at all, since their courses there have moved.
4. **The pass close-up is soft** at 12 km across (the data is 30 m). Recommended: frame the summit no closer than about 15 km across.

## Step 1.4 and script A

The first run: 0 unsupported sentences in script A (9 supported, 2 partly), all 3 planted errors flagged. **The owner took both rewordings** (5 Dec): `angriff` #1 "Dann greifen sie doch an."; `berg` "Vor allem Pferde und Lasttiere gehen verloren. Weniger durch den Feind, sagt Polybius – mehr durch den Berg." (about 72 words now, was 68). A fresh `fact-checker` read it again: both new sentences **supported**, 10 supported, 1 partly.

**New, and it matters for 1.6:** this run found `passhoehe` #3 "Dort liegt schon Schnee." only **partly** supported (the first run had passed it): Polybius 3.54.1 has snow gathering περὶ τοὺς ἄκρους, "around the tops", not clearly the pass where they camped; Livy 21.35.6–7 has snow falling during the stay. Not a contradiction for an issue, but the script's `see` turns "the ground there white". Recommendation for the owner: paint snow on the peaks around the pass, not on the saddle itself; or reword to "Auf den Gipfeln liegt schon Schnee, sagt Polybius." Check the fact `snow-lying-on-summit` against 3.54.1 with the research skill too: its claim may be wider than the Greek.

## Machine

Windows 11, RTX 3080 (off for rendering), 24 logical cores, Node 22.20, Chrome 158 (`C:/Program Files/Google/Chrome/Application/chrome.exe`), ffmpeg 8.1.2, Python 3.14 (not in the product). Windows voices: Hedda (de-DE), Zira (en-US).

## Known traps

- `content/checks/`, `content/verdicts/` and `content/reviews/` are guarded, even in shell commands that only mention them. Use the Edit tool for docs that name them.
- `npm run -s` when writing a packet to a file.
- The agent types may not be loaded in a session that started before their files existed: give a general-purpose agent the file's instructions verbatim.
- Never write code through escaped shell heredocs. Node's type stripping refuses constructor parameter properties (`constructor(private x)`): write fields out.
- OpenStreetMap's API answers 429 to Node's default user agent; `map fetch` sends its own.
- `stripTypeScriptTypes` prints an experimental warning when the stills server serves `.ts` files. Harmless.
- `data/provenance.json` is rewritten by `map fetch --record`: edit it again from the file, not from memory.
- Do not trust `history/content/`: written from memory.

## Open questions

- The speech in Livy: `poebene` #2 is only partly supported ("bei Livius erst am nächsten Morgen"); reword as proposed in #42, or leave it as a warning (owner).
- Length of the half minute: 39.1 s at 130 words a minute (plan: about 30 s); accept for step 1, or cut words (owner, #43).
- Which text-to-speech voice (step 2): engine, voice, and a licence that allows monetised videos.
- The owner's sample: about 10 facts per video. Proposed for now: the facts script A uses (11 facts).

## Next

1. Step 1.7, the film (Export lane, #15): frames from Chrome as Blobs, ffmpeg with fixed threads, two renders with the same bytes (gate G5).
2. The owner decides `poebene` #2 and the length of the half minute before the silent test (1.8, #17).
3. Library lane: the owner's book list (#21), then ingest of Word, PDF and scans (#22 to #25), built on invented books first.
