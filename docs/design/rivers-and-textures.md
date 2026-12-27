# Design topic: the river's look, and textures from the owner

**Status: partly decided.** The river: real banks close, a smoothed painted line wide (owner, 8 December 2026, [decisions](../decisions.md)). Textures: a trial first ([#175](https://github.com/ChrisKre/hannibal-studio/issues/175)). Still open: moving water, light on the water, sand banks, other elements of the map. Tracked by the discussion issue [#169](https://github.com/ChrisKre/hannibal-studio/issues/169). Agents add findings here; they do not build on the ideas or decide them. What is decided about the look is in the [style guide](../style.md); what the map shows that no fact backs is listed in [map](../map.md#what-no-fact-backs).

**Since 26 December 2026** the film's look is the [block style](../style.md#the-block-style) (built for the Rhône scenes). The river's shape, its banks and their data carry over; painted textures on counters and plates do not.

## What the owner said

7 December 2026, on the storyboard of the Rhône crossing: he does not like some elements of the map, the river above all (a flat blue band with a white line along it, jagged). He asks how the style can get better, and whether realistic seamless patterns he supplies could be laid over elements such as town walls.

## Why the river looks like this

- **Stairs.** The river line is computed on the water grid, 120 m cells over the whole catchment (`water` in each stage file), so the line steps in 120 m stairs. On the close stage of the crossing (20 m cells) the stairs show.
- **Beads and a white edge.** `drawRivers` in `src/web/painted.ts` strokes each segment on its own, in four passes: pale bank, dark edge, blue body, a light glint shifted up and left. The joins show as beads, and the glint reads as a white edge line.
- **Width.** The width grows with the land above the river, the same at every place on the Rhône. It is a sign, not the river's real width.
- **Place.** The line shows where water would run over today's surface, within about a cell; it is not the bank.

## Options mocked up

Rendered on the real close stage of the crossing (`rhone-crossing`) in the painted look, evening light, by a throwaway change to `drawRivers` (not in git; kept in the project's files as `map-styling/code/painted-river-mock.ts`). Top left to bottom right: A, B, C, D.

The crossing shot, 30 km wide:

![River options, 30 km wide](rivers/rivers-crossing.jpg)

A closer view, 10 km wide:

![River options, 10 km wide](rivers/rivers-close.jpg)

| | What it is | Gains | Costs |
|---|---|---|---|
| **A, now** | Four passes per segment | | Stairs, beads, white edge |
| **B, smooth** | The same line simplified (70 m) and rounded (four Chaikin steps), one stroke per river: damp darker bank multiplied into the meadow and blurred, shallow edge colour, deep middle, a faint sheen on the lit side | No stairs, painted water; works on every stage | Still a sign: same width everywhere, may lie a cell off the real river |
| **C, real banks** | The river surface from the Copernicus water body mask (the WBM of each tile, already among our inputs, 30 m), kept only where it joins the big river, blurred a little and sampled at 5 m with a soft cut, so the banks are round; damp bank and deep middle as in B. Small streams stay B | The real shape, islands and arms; reads as a river, not a line | It is **today's** Rhône, dammed and straightened. Close views only (the mask is 30 m) |
| **D, thin** | The reference look: a slim pale line with a dark hairline, barely growing | Calm, like the owner's reference stills | Too thin for a scene that happens on the river |

**Decided 8 December 2026:** C on close stages, fading to B as the camera pulls out, and B narrowed towards D on the campaign map. The river being crossed should look like a river.

### Findings

- C needs a filter: the mask also holds canals and reservoirs. Keeping only water joined to the big river removed most of them in the mock-up.
- C shows today's river. In 218 BC the lower Rhône was not dammed and likely wider and braided in places; no fact in the library says how it looked at the crossing. Either way it goes into "What no fact backs": today's river as a marked stand-in, or an invented wider river as a marked choice.
- B alone already removes what the owner named (stairs, white edge, flat band).

### Ideas not mocked up

- **Moving water:** slow ripple strokes drifting downstream, as a layer of their own so that a scene can switch them on; stronger on the crossing.
- **Light on the water:** the sheen follows the light ladder (warm in golden light, a cold glint at night).
- **Sand and gravel banks** at the inside of bends: invented, would be marked.

## Textures from the owner

Yes, they can help, but not everywhere.

**Where they help:** things the viewer sees close and that we now draw as flat colour: town walls, towers and roofs ([#144](https://github.com/ChrisKre/hannibal-studio/issues/144)), the wood of the counters, the papyrus of the plates, perhaps rock faces in the Alps. A texture is laid in as surface colour under our own light and shadow, and tinted to the theme's palette so it does not look like a photo pasted on a painting.

**Where they would not:** the wide ground. It is painted from the heights; a photo pattern repeated over 100 km shows as a grid and fights the painted look.

**What I would need for each texture:**

| | |
|---|---|
| Format | PNG, 8-bit sRGB (or a high-quality JPEG) |
| Size | Square, 1024 or 2048 px |
| Seamless | On both axes; no visible repeat at 3 by 3 |
| Light | Even and flat: no shadows or highlights baked in from one side, because our sun moves with the light ladder |
| View | Straight on: from above for roofs and wall tops, face-on for wall faces; no perspective |
| Scale | What one tile covers in reality (for example 4 m of wall) |
| Optional | A height or normal map of the same tile, so our light can raise the stones |
| Licence | Commercial use on a monetised YouTube channel, changing the picture, and keeping the file in the repository. CC0 or the owner's own photos are simplest. If the licence forbids passing the file on, it stays outside git like the books, and only its hash is recorded |

Each texture would be recorded in `data/provenance.json` with its source, licence and sha256, like the elevation tiles, so the same input gives the same film. The cloud sandbox cannot reach the usual free texture sites (ambientCG, Poly Haven), so textures from the owner are the way in.
