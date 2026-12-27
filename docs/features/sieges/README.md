# Sieges

**A big fortified city seen close up: units on its walls, engines in front of it, and a wall that breaks open.**

![The wall of Saguntum falls](evidence/wall-falls.jpg)

| | |
|---|---|
| **State** | The look is decided with Saguntum as the example. **Not built in the studio, and no fact backs its walls, towers or engines yet** |
| **Still open** | Walled towns as a stage ([#144](https://github.com/ChrisKre/hannibal-studio/issues/144)); how a position on a wall works in a fight ([troops in terrain](../../design/troops-in-terrain.md), waits for the owner); the colours of Syracuse and Massalia, once they matter |
| **Decided in** | [decisions](../../decisions.md#battles) |

## What the viewer sees

| Part | How it is drawn |
|---|---|
| Hill | The real hill of Saguntum from free height data, 4 m a cell, heights × 1.8; modern roads and terraces are smoothed away |
| Wall | A solid wall about 18 m high and 9 m thick that follows the ground, with a visible face, battlements and towers. Higher and thicker than life, so that blocks can stand on it |
| Units on the walls | Blocks in one file on the walk, nine on the corner tower, four on each tower of the citadel. A block has no fixed value here: this is a battle |
| Breach | Three towers and the wall between them tip outwards and leave rubble; units go through the gap |
| Six siege pieces | Ram under a shed, siege tower, stone thrower, bolt thrower, wooden screen, burning javelin |
| Fire | Flames, smoke and a glow on burning houses |

Saguntum is violet, `#5d3f74`. On the campaign map the city is a small model ([campaign map](../campaign-map/README.md#cities)); the camera can fall on it, and the model fades into the real hill.

## What the sources say

All in Livy (Spillan's translation, `library/free/livy-spillan/`). **These are passages to read, not facts yet.** A scene needs the facts first, from the Research lane.

| Picture | Passage |
|---|---|
| Sheds and rams against an angle of the wall on more level ground, a very large tower there | 21.7 |
| Three towers and the wall between them fall; both sides fight in lines between the ruins and the houses | 21.8 |
| The burning javelin | 21.8 |
| A movable tower higher than the walls, with engines on every storey | 21.11 |
| The wall's stones are filled with clay, not lime; men with pickaxes undermine it (not drawn yet) | 21.11 |
| The city is taken | 21.14 |

**Invented:** the wooden screens (Livy names sheds, no screens), the outline of the wall, the citadel, the houses, where the breach is, where the camps stand, and every movement of a unit. Facts exist only for the siege and the fall of the city (Polybius 3.17).

## How it is made

The kit in `scratch/blocks/saguntum/` draws it. The wall and the six pieces stand as planned pieces in `src/scene/block-elements.ts`, with test pictures in `docs/style/blocks/`; no renderer draws them, and a scene cannot name them.

## Other features

- **Needs:** facts for walls and engines ([facts and library](../facts-and-library/README.md)), [battles and units](../../design/battle-and-units.md), the [style guide](../../style.md).
- **Used by:** the Saguntum episode, first of all.
