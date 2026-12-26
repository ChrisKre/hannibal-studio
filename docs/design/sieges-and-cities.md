# Design topic: sieges and cities in the block style

**Status: the siege is decided, not built.** Drawn on 26 December 2026 for the owner's question how a big fortified place looks in the [block style](square-formations.md), with Saguntum and many units on the walls, and how the important cities can stand up on the campaign map. The owner accepted the siege of Saguntum the same day ("Yes I like the updates for Saguntum"), read here as: the walled city with units on its walls, the six pieces below, and violet for Saguntum, `#5d3f74` ([decisions](../decisions.md)). The sizes of cities on the wide map are decided in [the campaign map in the block style](campaign-map-blocks.md#size). Walled towns are tracked by [#144](https://github.com/ChrisKre/hannibal-studio/issues/144); the earlier drafts are in [standards-and-cities](standards-and-cities.md#walled-towns).

Pictures and clips: the private canvas "Sieges and cities in blocks", <https://claude.ai/artifact/CJLMbuVvth334jfrmk8g43>. Prototype code and clips are outside git, in the project files under `map-depth/cities/`.

## The siege stage

![The wall of Saguntum falls](sieges-and-cities/wall-falls.jpg)

| Part | How it is drawn |
|---|---|
| Hill | The real hill of Saguntum from free height data, 4 m a cell, heights × 1.8; modern roads and terraces on the plain are smoothed away |
| Wall | A solid wall about 18 m high and 9 m thick that follows the ground, with a visible face, battlements and towers. This answers the owner's point of 7 December that walls lacked depth |
| Units on the walls | Blocks in one file on the walk of the wall, nine on the corner tower, four on each tower of the citadel. A block is never a number of men |
| Breach | Three towers and the wall between them are separate pieces that tip outwards and leave rubble; units go through the gap |
| Pieces for sieges | Ram under a shed, siege tower, stone thrower, bolt thrower, wooden screen, burning javelin |
| Fire | Flames, smoke and a glow on burning houses |

What the pictures rest on, all in Livy (Spillan's translation, `library/free/livy-spillan/`):

| Picture | Passage |
|---|---|
| Sheds and rams against an angle of the wall on more level ground, a very large tower there | 21.7 |
| Three towers and the wall between them fall; both sides fight in lines between the ruins and the houses | 21.8 |
| The burning javelin | 21.8 |
| A movable tower higher than the walls, with engines on every storey | 21.11 |
| The wall's stones are filled with clay, not lime; men with pickaxes undermine it (not drawn yet) | 21.11 |
| The city is taken | 21.14 |

**No fact backs any of it yet.** The project has facts for the siege and the fall of the city (Polybius 3.17), but none for walls, towers or engines. A scene needs them first, from the Research lane. Invented: the wooden screens (Livy names sheds, no screens), the outline of the wall, the citadel, the houses, where the breach is, where the camps stand, and every movement of a unit. The wall is higher and thicker than life so that blocks can stand on it.

## Cities on the campaign map

![Raised cities on the campaign map](sieges-and-cities/campaign-cities.jpg)

- Each important city is a small model, far larger than life, on the map's own ground and in the map's own light, with a long shadow.
- Three sizes by importance: Rome and Carthage; New Carthage, Saguntum and Syracuse; Massalia, Capua and Tarentum. The third size disappears on the widest view.
- A city keeps its share of the picture while the view widens or narrows, so it stays readable.
- Each has one shape that tells it apart: the round harbour of Carthage, the hills of Rome, the ridge of Saguntum, the island of Syracuse. The shapes are simplified from general knowledge and have no source yet.
- The line under the name and the roof of the main building show who holds the city, in the decided colours.
- States: free, under siege (units and camps in a ring), burning.

![Eight cities](sieges-and-cities/eight-cities.jpg)

The campaign map can also hand over to the siege: the camera falls on Saguntum and the model fades into the real hill. The clip `zoom.mp4` shows it with the sizes decided on 26 December; the two pictures above still show the older, larger cities.

## Decided

**The siege and its pieces** (owner, 26 December 2026). They stand as planned pieces in `src/scene/block-elements.ts`, with test pictures in `docs/style/blocks/`; no renderer draws them yet.

**Saguntum is violet** (owner, 26 December 2026). Orange was close to fire and to gold; stone white got lost on the walls.

## Open for the owner

1. **The colours of Syracuse and Massalia**, stone grey here, once they matter.
2. **Which other cities** are important enough for a model.

## Measured

Without a graphics card, in one browser, one picture of the siege or the map at 1920 × 1080 took about 2 to 4 seconds. Not measured on the owner's PC. Not tested: the pieces in a real scene file, the check that units stand on ground, Saguntum's colour in the realm plates.
