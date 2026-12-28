# Encounters: evidence

**A trial of 28 December 2026 in a throw-away copy, on top of pull request 538.** Real renderer, real ground at the Rhône, invented troops: nothing in the clip is a claim about history. Nothing of it is in the studio.

| What must hold | Shown by | Result |
|---|---|---|
| One order is enough for a whole encounter | Ten encounters in one test scene; 4 to 8 units each | ✔ Each order became 10 to 29 steps |
| Attacks from the side and the rear | ![](sides.jpg) | ✔ The first try stopped short of the foe; fixed in the trial |
| Horse has a rhythm of its own | ![](foot-and-horse.jpg) | ✔ For horse against horse. Horse against the front of foot not tried |
| Versions look different | ![](three-versions.jpg) | ✔ Measured (below); the owner has not judged it yet |
| The same version gives the same fight | `vary.ts` with versions 7, 7, 7 | ✔ 0.00 apart |
| More than two, one after the other | ![](chain.jpg) | ✔ |
| A rampart takes part | ![](rampart.jpg) | ✔ With the prototype of workshop C |

**How far apart the versions are**, in block lengths, the front line of one against another, from 11 to 26 seconds after the order begins:

| Versions | Mean | Least |
|---|---|---|
| 1, 2, 3 | 1.58 | 0.54 |
| 4, 5, 6 | 1.22 | 0.38 |
| 7, 8, 9 | 1.44 | 0.57 |
| 10, 11, 12 | 1.00 | 0.18 |

**What failed or was not tried**

- Three blocks in ten encounters fell a moment before a foe stood beside them; the check names them. The editor workshop's versions had the same fault. Losses must begin at the real contact and be tied to the nearest foe.
- Not tried: the Rhône's real fights rewritten as orders, a closed ring, light troops, elephants, woods, walls, sound.
- Working out all ten encounters took about 6 seconds on this machine, once per change. A single fight of 600 blocks, about the size of Cannae, takes 5 seconds for a minute of film.

**To make it again:** the code is in [`scratch/encounters/`](../../../../scratch/encounters/README.md). The clip is in the project files, `battle/encounters-trial.mp4`.
