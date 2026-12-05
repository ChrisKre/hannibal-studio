# Terrain

How the land on the map is made, and where it cannot be trusted.

## How it is made

No fine elevation data can be reached from where this was built, so the terrain combines what is measured with what is calculated.

- **Measured:** a 9 km elevation grid, the ground height at about 37,000 towns, the courses of rivers, and 21 passes and peaks.
- **Calculated:** everything between. Simulated rivers carve valleys and ridges, from 4 km cells down to 250 m, and to 125 m in the western Alps, along the march and around the battlefields. Each area keeps its measured average height, valleys pass through the real towns, and near towns the measurements win.

So the main valleys are real, but **an individual ridge or side valley may not exist**. One town in eight never influences the result and is used only to measure it; [accuracy.md](accuracy.md) has the errors. Anything that needs a true height, such as the march, should use the towns and passes and not the ground between them.

To tune the terrain, edit `crates/terrain/src/terrain.rs` and try a small area with `cargo run --release --example crop`.

## Real 30 m elevation

On a computer with ordinary internet access, this downloads measured terrain for the western Alps, which replaces the calculated terrain there:

```
cargo run --release -- fetch-elevation
make serve
```

Use `--area west,south,east,north` for somewhere else, or `--all` for the whole map, which is many gigabytes. The data is averaged to about 185 m. This was tested against a local stand-in server, not yet against the real one. Tiles you already have (`.hgt`, `.tif` or a `.zip` of either) can be added with `add-elevation FOLDER`.

## What else the map does not show

- **Ancient shores and rivers.** Coasts and rivers are modern. The Po delta, Ostia, Utica and the drained Fucine Lake all looked different. Modern reservoirs are removed, and each river is rejoined along the shortest path inside the old outline, which is an estimate.
- **Checked references.** Pass and peak heights, place positions and island areas were written from general knowledge and are marked unverified.
