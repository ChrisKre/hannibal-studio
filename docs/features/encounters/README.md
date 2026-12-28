# Encounters: how troops move, meet and stand in the ground

**Two or more things on the map meet, and the picture shows what happens between them: they fight, give way, flee, or hold a rampart.**

| | |
|---|---|
| **State** | Single movements and fights are built, step by step, and used for the Rhône crossing. Giving one order for a whole encounter is an idea with a trial clip, **not built** |
| **Still open** | [proposal.md](proposal.md): the result of the workshop of 28 December 2026, waits for the owner |
| **Decided in** | [decisions](../../decisions.md#battles) |

## What exists

| What | Where |
|---|---|
| Units of foot and horse march (also as a column through a valley), attack, give ground, lose blocks, flee, split and step ashore | [battles and units](../../design/battle-and-units.md), `src/scene/battle.ts` |
| Every speed of a fight in one file, horse with its own | `data/battle-tempo.json` |
| How a scene writes a fight down | [battles, block by block](../scenes/formats.md#battles-block-by-block) |
| Troops on heights, ramparts and walls: decided, ramparts and walls not built | [troops in the terrain](../../design/troops-in-terrain.md) |
| What a unit is and looks like | [square formations](../../design/square-formations.md), [style guide](../../style.md#the-pieces) |

## Rules that already hold

- **Who wins, who flees and who falls on whom is a claim.** It names a fact or says `assume`.
- **No number of blocks is a number of men** in a battle; only the ratio of the two sides is right.
- **The same scene file gives the same film.**
- **A fight is slow and heavy,** and the picture is at least 4 km wide.
