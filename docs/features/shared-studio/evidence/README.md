# How the pictures of a people on the move were made

Test pictures of 30 December 2026. They belong to no episode: the scenes are invented, and the ground is the storyboard's example ground, because no close stage of Gaul is built yet.

```sh
BLOCKS_DIR=/mnt/project-files/blocks/gaul HANNIBAL_ROOT=/tmp/people node scratch/people-and-wagons/stills.ts OUT [SCENE…]
```

| Picture | Scene in `scratch/people-and-wagons/scenes.json` | What it shows |
|---|---|---|
| [trek-turns.jpg](trek-turns.jpg) | `wende`, second 27 | The head comes back while the rear still arrives |
| [wagon-ring.jpg](wagon-ring.jpg) | `wagenburg`, second 26 | Romans before the wagons, Helvetii on and behind them |
| [sides.jpg](sides.jpg) | `seiten-bloecke`, second 2 | Rome, Helvetii and Aedui as blocks |

**Hannibal's pictures did not change.** Nine stills with the Hannibal settings were drawn with the code before and after: blocks, men and mass close up, camp, column, elephant, paddock and fire, a battle at two moments, and three armies with their banners on a map. All nine files are the same to the byte. The same second drawn twice gives the same bytes too.
