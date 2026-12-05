# Simulation

Battles and marches that are calculated instead of staged: the soldiers on screen follow the rules and the numbers, not an animator's hand. None of this is built. [plan.md](plan.md#parked) says when it is looked at again.

## Steps

| Step | What it adds | Done when |
|---|---|---|
| **Battle engine** | Agents, formations, combat, morale, spatial indexing, multithreading, invariants. | Soldiers are conserved, and every casualty traces to an event. |
| **Battles** | Trebia, Trasimene and Cannae; then Zama, elephants and the counterfactual editor. They play on the stages from step 5 of the plan. | Cannae meets its success criteria. |
| **The march** | Supply and march engine with Monte Carlo, the 218 BC march end to end, and a validation dashboard. | 1,000 runs are scored against Polybius. |
| **Finish** | Performance, validation report, complete test suite. | All success criteria below are measured and reported. |

## Success criteria

These came first and still stand:

- Seeded runs replay to identical checksums.
- Every battle conserves soldiers, and every casualty traces to a logged event.
- 1,000 Monte Carlo runs of the 218 BC march are scored against Polybius's arrival strength and timings.
- Historical Cannae produces encirclement in at least 90% of seeds, with losses inside the sources' range.
- A 6-hour Cannae with 130,000 agents simulates within a set time on 4 cores.
- Playwright verifies playback, and video exports hash identically.

## Proposed answers to open questions

| Goal | Proposal | Settle in |
|---|---|---|
| 1,000 march runs scored against Polybius | Fit losses and pace up to the Rhône crossing only. Score the Alpine leg and arrival strength as unseen results, so the score is not circular. | The march |
| Encirclement in at least 90% of seeds | Write down a measurable definition first. Run many seeds at reduced scale, and check them against a few full-size runs. Encirclement should become rarer when the cavalry's rear attack is removed. | Battle engine, battles |
| Losses inside the sources' range | Check Polybius and Livy against the texts, and set the range. From memory, Polybius's Roman infantry figures add up to more than the army he gives, so they cannot all hold if soldiers are conserved. | Once the texts are in, and before the battles |
| 6-hour Cannae within a set time | 10 minutes on 4 threads, to be confirmed by a prototype. | Battle engine |
| Replay size | Save positions every 10 seconds and interpolate. | Battle engine |
| Identical video hashes | Done: two films of the same scene are identical, which a test checks. It holds for the same ffmpeg and browser. | Done |

## Edits and animation

Owners edit what happens and when; the software creates the movement. Campaign entries have dates and stops, and the timeline moves armies between them. Staged battles glide unit blocks between set moments and are labelled as illustrations. Simulated battles take formations and orders as input, and their soldiers are never edited, because every casualty must trace to a logged event. Captions, arrows and camera moves sit on top of any of these. A recording remembers which version of its orders it came from, and is marked out of date when they change.

## Heights

Terrain between measured points is calculated. The march engine must take heights from towns and passes, and treat the 1 km height and slope grids as scenery.
