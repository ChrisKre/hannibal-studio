# Map styles

Prototypes of six looks for the data series, on one place and one dataset: [what they showed](../../docs/design/map-styles.md). Not part of the studio.

1. `npm install` in this folder (fonts and the outline).
2. Download and unpack [population](https://www.destatis.de/static/DE/zensus/gitterdaten/Zensus2022_Bevoelkerungszahl.zip) and [mean age](https://www.destatis.de/static/DE/zensus/gitterdaten/Durchschnittsalter_in_Gitterzellen.zip) (used here: sha256 `1a8428d3…` and `d733805a…`, 30 December 2026).
3. `node prep.ts POPULATION_1km.csv AGE_1km.csv GRID_DIR`
4. `node shot.ts GRID_DIR OUT_DIR papier linien druck stickerei sand zahlen` for the pictures, `node shot.ts GRID_DIR OUT_DIR --clip papier` (or `linien`) for a clip. With `FROM` and `TO` in seconds, parts can run side by side.

`common.js` holds the data, frame, places and words, `styles/` one file per look, `clips.js` what moves. Playwright and ffmpeg must be installed.
