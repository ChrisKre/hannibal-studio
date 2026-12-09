# Style guide

How the videos look, so that twenty minutes of film look like one hand and nobody has to guess. Every rule is a number or a still. Each row says where it stands:

- **Decided**: the owner chose it on the style sheet (6 and 7 December 2026, [decisions](decisions.md)).
- **Proposal**: a number from the mock-ups that the owner has seen in a picture but not fixed. It holds until someone brings a better one.
- **Open**: not clear yet; the row links its discussion. Do not build on it.

**In the code** ([map](map.md#the-painted-look)): all ten layers, with the rungs day, evening and golden hour (night is the scene's night mood), wood counters in both styles, standards of rank 1 and 2, sheets and lettering. The owner chose this look for the film on 7 December 2026, having seen the half minute in both; `--look fresco` still draws the old one. A scene file cannot yet name a hero counter, a standard or a counter style per group; source cards and evidence tags are not built. The mock-up code is outside git ([painted-look-and-effects](design/painted-look-and-effects.md)). Sizes are in layout units: 720 on the short side of the picture.

## House style and campaign theme

The look has two levels (decided). The **house style** is the same in every campaign and makes a video recognisably this channel. A **campaign theme** is a small set of values on top, so a new campaign (Caesar, the Huns, a medieval one) is a new theme and not new drawing code.

| House style, shared | Campaign theme, set once per campaign |
|---|---|
| Layer order | Light: the ladder's sun positions and colour grade, the night colour |
| Counter signs, their states and how they move | Palette: ground, rock, woods, rivers, the sides' colours |
| Date scroll, source cards, tags, time track | Material of counters and sheets |
| Effects and camera rules | Lettering |
| Layout sizes and margins | Ornament: standards' finial and emblem, portrait frame |

The rest of this page is the house style and the **Hannibal theme**.

## Layer order

Decided. Bottom to top, each drawn on its own so that it can be faded, moved or timed: ground, land (pictures up to about 100 km, [below](#hatched-land)), rivers, path, woods, snow, light, paper, troops, standards, words. The path belongs to the ground, under the woods.

## Light

Decided: a theme has a **ladder of four lights**, and a scene's time track picks the rung. Evening is the default when a scene names no time. The light follows the hour the script names and moves continuously when time is fast-forwarded ([#146](https://github.com/ChrisKre/hannibal-studio/issues/146)). Each hour names its fact or is marked as an assumption; the time plate shows in the preview and is hidden in the film.

| Rung | Sun (towards east, north, up) | Warm grade | Cast shadows | Use | Still |
|---|---|---|---|---|---|
| Day | −0.6, 0.5, 0.8 | 0.15 | none | Plain explaining | [still](style/light-day.jpg) |
| Evening (default) | −0.8, 0.35, 0.5 | 0.5 | soft, strength 0.4 | Most scenes | [still](style/light-evening.jpg) |
| Golden hour | −0.9, 0.3, 0.27 | 0.85 | long, strength 0.58 | Key moments | [still](style/light-golden-hour.jpg) |
| Night | as evening | 0.1 | as evening | Where a fact gives night | [still](style/light-night.jpg) |

The rungs are decided; the numbers are proposals. The stills carry the time plate, which the film hides. Known limit: golden hour lowers the contrast of small signs, so counters in it should not be smaller than 19 units.

## Palette (Hannibal theme)

Decided: palette A, the evening palette. Two alternatives stay on file for later scenes, not for mixing inside one: wall painting (matte ochre and terracotta) and Mediterranean (olive green, pale limestone, deep blue water). Dropped: mosaic ground, the pale old-map palette.

Ground colour by height (proposal):

| Height, m | 0 | 450 | 900 | 1400 | 1900 | 2400 | 2900 | 3500 |
|---|---|---|---|---|---|---|---|---|
| Colour | `#a2a348` | `#9fa046` | `#9c9a48` | `#a39458` | `#b0996c` | `#b89c7c` | `#cdb89a` | `#eadcc6` |

| Part | Colours | Standing |
|---|---|---|
| Rock on steep ground | `#b09672` | Proposal |
| Shade, light, cast shadow | `#2b1a10`, `#ffe9b8`, `#3b2a3f` | Proposal |
| Woods, dark to lit | `#263014`, `#40501f`, `#6b7a30`, `#e0cc80` | Proposal; woods are invented ([#145](https://github.com/ChrisKre/hannibal-studio/issues/145)) |
| Rivers: damp bank (multiplied into the ground), shallow edge, deep middle, sheen | `#5c682e`, `#5f8aa3`, `#2f5a78`, `#9fb9c6` | Decided 8 Dec 2026: real banks close, a smoothed painted line wide, no white edge ([map](map.md#the-painted-look)) |

Colours per side, as fill and light edge:

| Side | Fill | Light | Standing |
|---|---|---|---|
| Carthaginians | `#1f4a2c` | `#4e7d58` | Decided 8 Dec 2026: dark green on every element, counters and realm plates alike ([decisions](decisions.md)) |
| The marching column | `#1f4a2c` | `#4e7d58` | Carthage's own colour (one empire, one colour, 8 Dec 2026) |
| Allobroges and other Gauls | `#2a5876` | `#5f90b0` | Proposal |
| Romans | `#8f2a22` | `#c66a5c` | Proposal; the realm plates of Rome take it too |

**One empire, one colour** (decided 8 Dec 2026): an empire's counters, columns and realm plates share one colour, set once in the theme's `empires` table (`src/web/theme.ts`); `npm run check` fails when they differ.

## Counters

Decided: counters are **painted wood blocks** in two styles, both kept, and a scene or a single group in it can name which one it uses. Each has a plain state and a hero state. The signs never change between campaigns. Dropped: glazed tile, bronze. [Still](style/counters-wood.jpg).

| Style | Look |
|---|---|
| `wood-worn` (W1) | Wooden rim with grain, painted face in the side's colour, paint worn at the edges, cream sign |
| `wood-clean` (W2) | Wooden rim, clean colour face, cream sign, the block's side visible below and right |
| `wood-face` (default since 8 Dec 2026) | No rim: the side's colour over the whole block, the grain showing through, a light bevel above left, cream sign |

| Sign | Means |
|---|---|
| Crossed diagonals | Foot |
| One diagonal | Horse; also the marching column |
| Bow with arrow | Archers (only where a fact names them) |

| State | When | Look |
|---|---|---|
| Plain | Marching, wide views | The block alone |
| Hero | The camera is close and the unit is what the beat is about | 1.3 times the size, a rim in the side's light colour, its name on a sheet below |

Sizes by camera distance (proposals, from the mock-ups):

| Camera, metres per unit | Counter size, units | Note |
|---|---|---|
| Wider than 12 | 15 (column), 19 (others) | Below 13 the sign stops reading |
| 5 to 6.5 | 20 to 27 | Fights read best here |
| Closer than 5 | Do not go closer on open ground | The invented woods dwarf the troops |

## Standards

Decided: three ranks, the portrait inside the cloth of rank 1, the wooden pole. [Still](style/standards.jpg).

| Rank | For | Pole | Cloth | Detail | Standing |
|---|---|---|---|---|---|
| 1 | The commander | 132 | 60 × 72 | Gilt border and fringe, finial (crescent over a disc), tassels, round portrait place 34 across, name sheet above in 14 | Decided; sizes are proposals |
| 2 | Officers | 92 | 40 × 44 | Emblem only, name sheet in 10.5 | Decided; sizes are proposals |
| 3 | Minor figures | | | The pennant was not liked | Open, [#143](https://github.com/ChrisKre/hannibal-studio/issues/143) |

Portraits (source, who, how an illustration is marked) and each side's emblem are open, [#143](https://github.com/ChrisKre/hannibal-studio/issues/143). Until then the portrait place stays empty.

## Lettering

| Use | Typeface | Size | Standing |
|---|---|---|---|
| Names, dates, region names | Cinzel 700, capitals | Date scroll 17, labels 14, region names 30 at half strength | Typeface decided; sizes proposals |
| Card headings | Cinzel 700, letter-spaced | 12 | Proposal |
| Card text | Alegreya 700 and italic | 16 | Proposal |
| Captions | Alegreya Sans 500 | 19 | Proposal |

Labels on the map are cream (`#fbf6e8`) with a dark soft shadow.

## Sheets: scroll, cards, tags

Decided: one material for all of them, between parchment and papyrus (lighter than full papyrus), and **no meander** or other border ornament. [Still](style/sheets.jpg): the material lies between AB2 and AB3 there.

| Part | Shape | Standing |
|---|---|---|
| Material | Fill 62 % of the way from `#eee3c6` to `#d8be86`, faint woven fibres, slightly rough edge, ink `#2b1a0c` | Material decided; numbers proposals |
| Date scroll | Top left at 18, 16; height 34; a rolled end at each side | Position decided |
| Source card | Width 330; heading, one bold line, one italic line | Proposal |
| Caption | Centred, 76 above the lower edge, height 42 | Proposal |
| Evidence tag | Height 30, a 6-wide edge: green `#3d6b3a` for a compared fact, red `#a2462c` for shown without a source | Colours proposal; whether tags show in the film is open, [#145](https://github.com/ChrisKre/hannibal-studio/issues/145) |

## Effects

The owner liked every effect in the catalogue of the [design page](design/painted-look-and-effects.md#effects). Which a video uses, how long each may last and what a picture may show beyond its fact are open, [#145](https://github.com/ChrisKre/hannibal-studio/issues/145). Two rules stand already: every beat names something visible that happens, and an effect is a claim that needs its fact or a mark.

### Fights (decided 8 Dec)

- **Contact:** the two bodies' counters close until their faces press together, then rub slowly: a slide along the line where they meet about every five seconds, a push about every three, a slight turn. The loser's counter darkens, cracks spread in from the blow's edge and branch, corners chip to bare wood; at the moment it dies it fades to nothing over 0.9 s, and stays gone. A loser's counter that lives (it flees) keeps half its cracks. The winner does not crack. The scene must bring the bodies within three counters of each other: the rub does not carry them across the map. Slow: a fight runs for as long as the voice explains it.
- **Distance:** a volley of arrows (a few drawn for many) arcs high from the shooters onto their target, each with its shadow on the ground below it, and stays stuck slanting in the ground for 2.5 s.
- Canvases: `npm run elements -- canvas fight volley`.

### Counters on busy land (storyboard v7, proposal)

On the hatched land (PR 240) the dark green counters sank into green patches. Every `wood-face` counter now sits on a thin cream border (`#efe2bf`, 9 % of the face each side) with a soft shadow; the face keeps its empire's colour. Option A of three shown to the owner (B a dark shadow pool, C a pale clearing in the land); until the owner picks, A stands as a proposal.

### Highlights (storyboard v7)

A warm gold glow (three strokes: wide and faint, middle, thin core) runs along a line in its seconds, then breathes about every two seconds; for naming a river or a road while the voice does.

### Pace (film cut 1, 9 Dec)

The owner on film cut 1: "the troops move way too fast". A mark the eye can see (in the picture, not faded out) moves over the ground at most **32 layout units a second** on screen, about one and a half counters, whatever the camera does: a counter takes at least forty seconds to cross the picture. The number is a proposal; the rule is the owner's. A march too long for its sentence is not raced: the mark sets out at the pace, fades, the camera or a cut carries the time, and it fades in where it arrives (Hanno's day march, Scipio's voyage from Pisa). `npm run scene -- pace SCENE` names every faster move; `npm run check` refuses it (the half-minute Alps film of step 1, made before the rule, only warns).

## Hatched land

Decided 8 December 2026 (owner's pick, variant C; [#236](https://github.com/ChrisKre/hannibal-studio/issues/236)). In every picture up to about 100 km wide the bare painted ground comes to life, after the owner's reference stills: irregular patches about 900 m across in ripe, green, fallow and olive tints, each hatched in its own direction (stripes about 18 m apart), lighter and darker meadow mottle, grass tufts in drifts, winding dirt tracks, a dark floor under the woods, and finer, denser woods (crowns about 24 m apart). The layer is `land`, above the ground and below the rivers, and is **invented**: it claims nothing about farming in 218 BC ([map](map.md#what-no-fact-backs)).

It looks the same kind of land at every width a film uses (owner, 9 Dec, film cut 1: "not applied consistently", [#270](https://github.com/ChrisKre/hannibal-studio/issues/270)). Nothing fades with the camera up to 100 km pictures; instead the hatching and the patches keep their size **on screen**: the stripes stay about 4½ pixels apart (18 m close up, 36, 72 m… further out), and the patches stay at least about 48 pixels across (900 m close up, 1.8, 3.6 km… further out). The two nearest tile levels are crossfaded during a zoom, so nothing pops.

| Picture width (16:9) | What shows |
|---|---|
| Up to 25 km | All of it, with the fine woods (crowns about 24 m apart) |
| 25 to 40 km | The fine woods give way to the wide woods |
| 40 to 100 km | Patches, hatching, mottle, tracks, wood floor; the wide woods |
| 100 to 150 km | The land fades into the plain ground; the campaign map shows none |

The widths go by metres per unit, so 1080p and 4K look the same. Values: `theme.land` in `src/web/theme.ts`; code: `src/web/land.ts`.

![Hatched land, 5 km picture](style/land-close.jpg)
![Hatched land, 18 km picture](style/land-middle.jpg)
![Film cut 1 before and after #270: der-fluss (50 km), hanno and rauch (night), von-hinten (8 km)](style/land-widths.jpg)

## Realms on the campaign map

Decided 8 December 2026 ([design](design/campaign-map-gilded.md), building in [#211](https://github.com/ChrisKre/hannibal-studio/issues/211)): **Gilded**. Ruled ground is a raised plate in the side's colour, laid on the ground's light and shade, with a soft drop shadow, a darker band inside the edge and a gold edge (#e0b956 to #f0c95e). The land border is solid where a fact fixes it, dashed for a reading, dotted where disputed. Allies are hatched in a lighter shade of the patron's colour. Realm names are gold Cinzel set into the plate. Under the plates: antique evening light, a teal sea, relief about twice the film's, woods as they are.

| Realm | Plate | Ally hatch |
|---|---|---|
| Rome | #8f2a22, Rome's colour (was #8e1b1b) | #c66a5c |
| Carthage | #1f4a2c dark green, Carthage's colour (was #4b1f5c Tyrian purple until 8 Dec 2026) | #4e7d58 |
| Spare, for later realms | #2d4f7c steel blue, #8a5d17 ochre, #3d4652 slate, #7a4a2a bronze, #2f5d3a forest green (at most one green per map: it sits close to the meadows) | lighter shade of the plate |

## Not in the style yet

| Element | Where |
|---|---|
| Walled towns | Open, [#144](https://github.com/ChrisKre/hannibal-studio/issues/144) |
| Houses as small signs, camp fires with smoke | Dropped by the owner; embers only where a beat names fires |
| Themes for other campaigns | When a campaign is planned |
