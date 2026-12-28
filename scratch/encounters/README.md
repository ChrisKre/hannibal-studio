# Encounters (workshop of 28 December 2026)

Throw-away code behind the clip and pictures of [the proposal](../../docs/features/encounters/proposal.md). A record, not run from here; it lay in a copy of the repository on top of pull request 538.

- `encounter.ts` (was `src/scene/`): turns one order into the steps of a battle.
- `engine.patch`: what the trial changed in `src/scene/battle.ts` and `blocks.ts` (attack from a side, version, place of losses). The rampart comes from the prototype of workshop C.
- `make.ts`: writes the test scene with all ten encounters. `vary.ts`: measures how far apart the front lines of different versions are.
